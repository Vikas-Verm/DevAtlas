import { app, BrowserWindow, ipcMain, session } from 'electron';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import {
  getApprovedDevelopmentRendererUrl,
  isAllowedDevelopmentNavigation,
} from './renderer-url.js';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const rendererUrl = getApprovedDevelopmentRendererUrl(process.env.DEVATLAS_RENDERER_URL);

function createWindow(): void {
  const brandingAsset = rendererUrl
    ? resolve(currentDirectory, '../../assets/branding/devatlas-logo.png')
    : join(currentDirectory, '../renderer/branding/devatlas-logo.png');
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    icon: brandingAsset,
    webPreferences: {
      preload: join(currentDirectory, '../preload/preload.js'),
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
      : url.startsWith('file://');
    if (!allowed) event.preventDefault();
  });
  if (rendererUrl) void window.loadURL(rendererUrl.href);
  else void window.loadFile(join(currentDirectory, '../renderer/index.html'));
}

app.whenReady().then(() => {
  app.setName('DevAtlas AI');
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
  ipcMain.handle('app.getMetadata', () => ({
    name: 'DevAtlas AI',
    version: app.getVersion(),
    aiEnabled: false,
    jiraConnected: false,
  }));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
