// Sandboxed Electron preloads require a CommonJS entry point.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import electron = require('electron');

const { contextBridge, ipcRenderer } = electron;

contextBridge.exposeInMainWorld('devatlas', {
  getMetadata: () => ipcRenderer.invoke('app.getMetadata'),
  selectFolder: (input?: { workspaceName?: string; projectName?: string; role?: string }) =>
    ipcRenderer.invoke('workspace.selectFolder', input),
  listWorkspace: () => ipcRenderer.invoke('workspace.list'),
  disconnectProject: (input: { workspaceId: string; projectId: string }) =>
    ipcRenderer.invoke('workspace.disconnect', input),
  reconnectProject: (input: { workspaceId: string; projectId: string }) =>
    ipcRenderer.invoke('workspace.reconnect', input),
  observeProject: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
    maxDepth?: 4 | 8 | 12;
  }) => ipcRenderer.invoke('workspace.observe', input),
  discoverStructure: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
    maxDepth: 4 | 8 | 12;
  }) => ipcRenderer.invoke('workspace.discoverStructure', input),
  authorizeSourceAnalysis: (input: { workspaceId: string; projectId: string; grantId: string }) =>
    ipcRenderer.invoke('workspace.authorizeSourceAnalysis', input),
  analyzeSymbols: (input: { authorizationId: string; entryIds: string[] }) =>
    ipcRenderer.invoke('workspace.analyzeSymbols', input),
  authorizeDependencyAnalysis: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
  }) => ipcRenderer.invoke('workspace.authorizeDependencyAnalysis', input),
  analyzeDependencies: (input: { authorizationId: string; entryIds: string[] }) =>
    ipcRenderer.invoke('workspace.analyzeDependencies', input),
  authorizeApplicationAnalysis: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
  }) => ipcRenderer.invoke('workspace.authorizeApplicationAnalysis', input),
  analyzeApplication: (input: { authorizationId: string; entryIds: string[] }) =>
    ipcRenderer.invoke('workspace.analyzeApplication', input),
  authorizeDataBoundaries: (input: { workspaceId: string; projectId: string; grantId: string }) =>
    ipcRenderer.invoke('workspace.authorizeDataBoundaries', input),
  analyzeDataBoundaries: (input: { authorizationId: string; entryIds: string[] }) =>
    ipcRenderer.invoke('workspace.analyzeDataBoundaries', input),
  authorizeConfigurationRules: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
  }) => ipcRenderer.invoke('workspace.authorizeConfigurationRules', input),
  analyzeConfigurationRules: (input: { authorizationId: string; entryIds: string[] }) =>
    ipcRenderer.invoke('workspace.analyzeConfigurationRules', input),
  updateKnowledge: (input: { workspaceId: string; projectId: string; grantId: string }) =>
    ipcRenderer.invoke('workspace.updateKnowledge', input),
  getKnowledgeStatus: (input: { workspaceId: string; projectId: string }) =>
    ipcRenderer.invoke('workspace.getKnowledgeStatus', input),
  authorizeMultiBatch: (input: {
    workspaceId: string;
    projectId: string;
    grantId: string;
    plan: {
      batchSize: number;
      maxFiles: number;
      maxBatches: number;
      maxTotalBytes: number;
      maxDurationMs: number;
    };
  }) => ipcRenderer.invoke('workspace.authorizeMultiBatch', input),
  startMultiBatch: (input: { jobId: string }) =>
    ipcRenderer.invoke('workspace.startMultiBatch', input),
  getMultiBatchStatus: (input: { jobId: string }) =>
    ipcRenderer.invoke('workspace.getMultiBatchStatus', input),
  resumeMultiBatch: (input: { jobId: string }) =>
    ipcRenderer.invoke('workspace.resumeMultiBatch', input),
  cancelMultiBatch: (input: { jobId: string }) =>
    ipcRenderer.invoke('workspace.cancelMultiBatch', input),
  revokeMultiBatch: (input: { jobId: string }) =>
    ipcRenderer.invoke('workspace.revokeMultiBatch', input),
  listCrossRepositoryEvidence: (input: { workspaceId: string; projectId: string }) =>
    ipcRenderer.invoke('workspace.listCrossRepositoryEvidence', input),
  getCoreStatus: () => ipcRenderer.invoke('core.status'),
});
