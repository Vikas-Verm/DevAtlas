import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, mkdirSync } from 'node:fs';
import {
  getApprovedDevelopmentRendererUrl,
  isAllowedDevelopmentNavigation,
} from './renderer-url.js';
import {
  JsonWorkspacePersistence,
  ManagedCoreEngineClient,
  ProjectObservationService,
  ProjectStructureService,
  SourceAnalysisService,
  DependencyAnalysisService,
  ApplicationAnalysisService,
  DataBoundariesAnalysisService,
  ConfigurationRulesAnalysisService,
  IncrementalKnowledgeService,
  CrossRepositoryRelationshipService,
  MultiBatchIndexingService,
  WorkspaceSessionManager,
} from '@devatlas/core-engine';
import { createWorkspaceIpcHandlers, isTrustedRendererOrigin } from './workspace-ipc.js';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const rendererFile = join(currentDirectory, '../renderer/index.html');
const rendererFileUrl = pathToFileURL(rendererFile).href;
const rendererUrl = app.isPackaged
  ? undefined
  : getApprovedDevelopmentRendererUrl(process.env.DEVATLAS_RENDERER_URL);
let workspaceManager: WorkspaceSessionManager;
let workspaceIpcRegistered = false;
const coreEngine = new ManagedCoreEngineClient();
let structureService: ProjectStructureService;
let sourceAnalysisService: SourceAnalysisService;
let dependencyAnalysisService: DependencyAnalysisService;
let applicationAnalysisService: ApplicationAnalysisService;
let dataBoundariesAnalysisService: DataBoundariesAnalysisService;
let configurationRulesAnalysisService: ConfigurationRulesAnalysisService;
let incrementalKnowledgeService: IncrementalKnowledgeService;
let crossRepositoryRelationshipService: CrossRepositoryRelationshipService;
let multiBatchIndexingService: MultiBatchIndexingService;
let shuttingDown = false;

function configureDevelopmentUserData(): void {
  if (app.isPackaged || !process.env.DEVATLAS_USER_DATA_DIR) return;
  const userDataPath = resolve(process.env.DEVATLAS_USER_DATA_DIR);
  const sessionDataPath = join(userDataPath, 'session-data');
  mkdirSync(userDataPath, { recursive: true });
  mkdirSync(sessionDataPath, { recursive: true });
  app.setPath('userData', userDataPath);
  app.setPath('sessionData', sessionDataPath);
}

function createWindow(): void {
  const brandingAsset = rendererUrl
    ? resolve(currentDirectory, '../../assets/branding/devatlas-logo.png')
    : join(currentDirectory, '../renderer/branding/devatlas-logo.png');
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    icon: brandingAsset,
    webPreferences: {
      preload: join(currentDirectory, '../preload/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    const allowed = rendererUrl
      ? isAllowedDevelopmentNavigation(rendererUrl.href, url)
      : url === rendererFileUrl;
    if (!allowed) event.preventDefault();
  });
  window.on('closed', () => workspaceManager.cleanup());
  if (rendererUrl) void window.loadURL(rendererUrl.href);
  else void window.loadFile(rendererFile);
  if (process.env.DEVATLAS_ELECTRON_SMOKE === '1') {
    window.webContents.once('did-finish-load', () => {
      void window.webContents
        .executeJavaScript(
          `(async () => {
            const bridge = window.devatlas;
            const metadata = await bridge?.getMetadata?.();
            return {
              available: Boolean(bridge),
        methods: ['getMetadata', 'getCoreStatus', 'selectFolder', 'listWorkspace', 'disconnectProject', 'reconnectProject', 'observeProject', 'discoverStructure', 'authorizeSourceAnalysis', 'analyzeSymbols', 'authorizeDependencyAnalysis', 'analyzeDependencies', 'authorizeApplicationAnalysis', 'analyzeApplication', 'authorizeDataBoundaries', 'analyzeDataBoundaries', 'authorizeConfigurationRules', 'analyzeConfigurationRules']
                .filter((method) => typeof bridge?.[method] === 'function'),
              coreState: metadata?.coreEngine?.state,
            };
          })()`,
          true,
        )
        .then((result) => {
          console.log(`DEVATLAS_ELECTRON_SMOKE ${JSON.stringify(result)}`);
          app.quit();
        })
        .catch((error: unknown) => {
          console.error('DEVATLAS_ELECTRON_SMOKE_ERROR', error);
          app.exit(1);
        });
    });
  }
}

configureDevelopmentUserData();

app.whenReady().then(async () => {
  app.setName('DevAtlas AI');
  workspaceManager = new WorkspaceSessionManager(
    undefined,
    'Local workspace',
    new JsonWorkspacePersistence(join(app.getPath('userData'), 'workspace-state.json')),
  );
  try {
    await coreEngine.start();
  } catch {
    // The desktop remains available for honest degraded-state rendering.
  }
  return workspaceManager.initialize().then(() => {
    const developmentBrandingAsset = resolve(
      currentDirectory,
      '../../assets/branding/devatlas-logo.png',
    );
    if (process.platform === 'darwin' && app.dock && existsSync(developmentBrandingAsset)) {
      app.dock.setIcon(developmentBrandingAsset);
    }
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) =>
      callback(false),
    );
    if (!workspaceIpcRegistered) {
      structureService = new ProjectStructureService(workspaceManager);
      sourceAnalysisService = new SourceAnalysisService(workspaceManager, structureService);
      dependencyAnalysisService = new DependencyAnalysisService(sourceAnalysisService);
      applicationAnalysisService = new ApplicationAnalysisService(sourceAnalysisService);
      dataBoundariesAnalysisService = new DataBoundariesAnalysisService(sourceAnalysisService);
      configurationRulesAnalysisService = new ConfigurationRulesAnalysisService(
        sourceAnalysisService,
      );
      incrementalKnowledgeService = new IncrementalKnowledgeService(
        workspaceManager,
        sourceAnalysisService,
      );
      crossRepositoryRelationshipService = new CrossRepositoryRelationshipService(workspaceManager);
      multiBatchIndexingService = new MultiBatchIndexingService(
        workspaceManager,
        sourceAnalysisService,
      );
      const handlers = createWorkspaceIpcHandlers(
        workspaceManager,
        dialog,
        BrowserWindow,
        (url) => isTrustedRendererOrigin(url, rendererUrl?.href, rendererFileUrl),
        new ProjectObservationService(workspaceManager),
        coreEngine,
        structureService,
        sourceAnalysisService,
        dependencyAnalysisService,
        applicationAnalysisService,
        dataBoundariesAnalysisService,
        configurationRulesAnalysisService,
        incrementalKnowledgeService,
        crossRepositoryRelationshipService,
        multiBatchIndexingService,
      );
      ipcMain.handle('workspace.selectFolder', handlers.selectFolder);
      ipcMain.handle('workspace.list', handlers.list);
      ipcMain.handle('workspace.disconnect', handlers.disconnect);
      ipcMain.handle('workspace.reconnect', handlers.reconnect);
      ipcMain.handle('workspace.observe', handlers.observe);
      ipcMain.handle('workspace.discoverStructure', handlers.discoverStructure);
      ipcMain.handle('workspace.authorizeSourceAnalysis', handlers.authorizeSourceAnalysis);
      ipcMain.handle('workspace.analyzeSymbols', handlers.analyzeSymbols);
      ipcMain.handle('workspace.authorizeDependencyAnalysis', handlers.authorizeDependencyAnalysis);
      ipcMain.handle('workspace.analyzeDependencies', handlers.analyzeDependencies);
      ipcMain.handle(
        'workspace.authorizeApplicationAnalysis',
        handlers.authorizeApplicationAnalysis,
      );
      ipcMain.handle('workspace.analyzeApplication', handlers.analyzeApplication);
      ipcMain.handle('workspace.authorizeDataBoundaries', handlers.authorizeDataBoundaries);
      ipcMain.handle('workspace.analyzeDataBoundaries', handlers.analyzeDataBoundaries);
      ipcMain.handle('workspace.authorizeConfigurationRules', handlers.authorizeConfigurationRules);
      ipcMain.handle('workspace.analyzeConfigurationRules', handlers.analyzeConfigurationRules);
      ipcMain.handle('workspace.updateKnowledge', handlers.updateKnowledge);
      ipcMain.handle('workspace.getKnowledgeStatus', handlers.getKnowledgeStatus);
      ipcMain.handle('workspace.authorizeMultiBatch', handlers.authorizeMultiBatch);
      ipcMain.handle('workspace.startMultiBatch', handlers.startMultiBatch);
      ipcMain.handle('workspace.getMultiBatchStatus', handlers.getMultiBatchStatus);
      ipcMain.handle('workspace.resumeMultiBatch', handlers.resumeMultiBatch);
      ipcMain.handle('workspace.cancelMultiBatch', handlers.cancelMultiBatch);
      ipcMain.handle('workspace.revokeMultiBatch', handlers.revokeMultiBatch);
      ipcMain.handle('workspace.listCrossRepositoryEvidence', handlers.listCrossRepositoryEvidence);
      ipcMain.handle('core.status', handlers.coreStatus);
      workspaceIpcRegistered = true;
    }
    ipcMain.handle('app.getMetadata', () => ({
      name: 'DevAtlas AI',
      version: app.getVersion(),
      aiEnabled: false,
      jiraConnected: false,
      coreEngine: coreEngine.getStatus(),
    }));
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
});
app.on('before-quit', (event) => {
  if (shuttingDown) return;
  event.preventDefault();
  shuttingDown = true;
  void coreEngine.stop().finally(() => app.quit());
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
