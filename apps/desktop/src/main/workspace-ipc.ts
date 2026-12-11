import {
  PROJECT_STRUCTURE_DEPTH_OPTIONS,
  isDiscoveryDepth,
  validateWorkspaceSelectionRequest,
  type WorkspaceSelectionRequest,
  type WorkspaceSessionManager,
  type ProjectObservationService,
  type ProjectStructureService,
  type SourceAnalysisService,
  type DependencyAnalysisService,
  type ApplicationAnalysisService,
  type DataBoundariesAnalysisService,
  type ConfigurationRulesAnalysisService,
  type IncrementalKnowledgeService,
  type CrossRepositoryRelationshipService,
  type MultiBatchIndexingService,
} from '@devatlas/core-engine';

export interface WorkspaceIpcEvent {
  sender: { id: number; mainFrame?: unknown };
  senderFrame?: unknown;
}

export interface WorkspaceDialog {
  showOpenDialog(
    window: unknown,
    options: { properties: ['openDirectory']; title: string },
  ): Promise<{ canceled: boolean; filePaths: string[] }>;
}

export interface WorkspaceWindowResolver {
  fromWebContents(sender: unknown): unknown;
}

export interface WorkspaceIpcHandlers {
  selectFolder(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  list(event: WorkspaceIpcEvent): unknown;
  disconnect(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  reconnect(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  observe(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  discoverStructure(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  authorizeSourceAnalysis(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  analyzeSymbols(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  authorizeDependencyAnalysis(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  analyzeDependencies(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  authorizeApplicationAnalysis(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  analyzeApplication(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  authorizeDataBoundaries(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  analyzeDataBoundaries(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  authorizeConfigurationRules(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  analyzeConfigurationRules(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  updateKnowledge(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  getKnowledgeStatus(event: WorkspaceIpcEvent, input: unknown): unknown;
  authorizeMultiBatch(event: WorkspaceIpcEvent, input: unknown): Promise<unknown>;
  startMultiBatch(event: WorkspaceIpcEvent, input: unknown): unknown;
  getMultiBatchStatus(event: WorkspaceIpcEvent, input: unknown): unknown;
  resumeMultiBatch(event: WorkspaceIpcEvent, input: unknown): unknown;
  cancelMultiBatch(event: WorkspaceIpcEvent, input: unknown): unknown;
  revokeMultiBatch(event: WorkspaceIpcEvent, input: unknown): unknown;
  listCrossRepositoryEvidence(event: WorkspaceIpcEvent, input: unknown): unknown;
  coreStatus(event: WorkspaceIpcEvent): unknown;
}

export interface CoreEngineStatusProvider {
  getStatus(): unknown;
}

function validFrame(event: WorkspaceIpcEvent, trustedOrigin: (url: string) => boolean): boolean {
  if (!event.senderFrame || event.sender.mainFrame !== event.senderFrame) return false;
  const frame = event.senderFrame as { url?: unknown };
  return typeof frame.url === 'string' && trustedOrigin(frame.url);
}

function validDisconnectInput(input: unknown): input is { workspaceId: string; projectId: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    Object.keys(value).length === 2 &&
    typeof value.workspaceId === 'string' &&
    typeof value.projectId === 'string' &&
    value.workspaceId.length > 0 &&
    value.projectId.length > 0
  );
}

function validProjectInput(input: unknown): input is { workspaceId: string; projectId: string } {
  return validDisconnectInput(input);
}

function validMultiBatchAuthorizationInput(input: unknown): input is {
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
} {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  const plan = value.plan;
  if (typeof plan !== 'object' || plan === null || Array.isArray(plan)) return false;
  const p = plan as Record<string, unknown>;
  return (
    Object.keys(value).length === 4 &&
    typeof value.workspaceId === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.grantId === 'string' &&
    Object.keys(p).length === 5 &&
    ['batchSize', 'maxFiles', 'maxBatches', 'maxTotalBytes', 'maxDurationMs'].every(
      (key) => typeof p[key] === 'number' && Number.isInteger(p[key]) && p[key] > 0,
    )
  );
}

function validJobInput(input: unknown): input is { jobId: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    Object.keys(value).length === 1 && typeof value.jobId === 'string' && value.jobId.length > 0
  );
}

function validObservationInput(
  input: unknown,
): input is { workspaceId: string; projectId: string; grantId: string; maxDepth?: 4 | 8 | 12 } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    (Object.keys(value).length === 3 || Object.keys(value).length === 4) &&
    typeof value.workspaceId === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.grantId === 'string' &&
    (value.maxDepth === undefined || isDiscoveryDepth(value.maxDepth)) &&
    value.workspaceId.length > 0 &&
    value.projectId.length > 0 &&
    value.grantId.length > 0
  );
}

function validStructureInput(
  input: unknown,
): input is { workspaceId: string; projectId: string; grantId: string; maxDepth: 4 | 8 | 12 } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    Object.keys(value).length === 4 &&
    typeof value.workspaceId === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.grantId === 'string' &&
    typeof value.maxDepth === 'number' &&
    Number.isInteger(value.maxDepth) &&
    PROJECT_STRUCTURE_DEPTH_OPTIONS.includes(value.maxDepth as 4 | 8 | 12) &&
    value.workspaceId.length > 0 &&
    value.projectId.length > 0 &&
    value.grantId.length > 0
  );
}

function validSourceAuthorizationInput(
  input: unknown,
): input is { workspaceId: string; projectId: string; grantId: string } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    Object.keys(value).length === 3 &&
    typeof value.workspaceId === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.grantId === 'string' &&
    value.workspaceId.length > 0 &&
    value.projectId.length > 0 &&
    value.grantId.length > 0
  );
}

function validSourceAnalysisInput(
  input: unknown,
): input is { authorizationId: string; entryIds: string[] } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return (
    Object.keys(value).length === 2 &&
    typeof value.authorizationId === 'string' &&
    value.authorizationId.length > 0 &&
    Array.isArray(value.entryIds) &&
    value.entryIds.length <= 32 &&
    value.entryIds.every((entryId) => typeof entryId === 'string' && entryId.length > 0)
  );
}

export function createWorkspaceIpcHandlers(
  manager: WorkspaceSessionManager,
  dialog: WorkspaceDialog,
  windows: WorkspaceWindowResolver,
  trustedOrigin: (url: string) => boolean,
  observations?: ProjectObservationService,
  coreEngine?: CoreEngineStatusProvider,
  structures?: ProjectStructureService,
  sourceAnalysis?: SourceAnalysisService,
  dependencies?: DependencyAnalysisService,
  applications?: ApplicationAnalysisService,
  dataBoundaries?: DataBoundariesAnalysisService,
  configurationRules?: ConfigurationRulesAnalysisService,
  knowledge?: IncrementalKnowledgeService,
  crossRepository?: CrossRepositoryRelationshipService,
  multiBatch?: MultiBatchIndexingService,
): WorkspaceIpcHandlers {
  function assertTrusted(event: WorkspaceIpcEvent): void {
    if (!validFrame(event, trustedOrigin)) throw new Error('PERMISSION_DENIED: untrusted renderer');
  }

  return {
    async selectFolder(event, input) {
      assertTrusted(event);
      const parsed = validateWorkspaceSelectionRequest(input);
      if (!parsed.ok) throw new Error('VALIDATION_ERROR: invalid workspace selection request');
      const selection = await dialog.showOpenDialog(windows.fromWebContents(event.sender), {
        properties: ['openDirectory'],
        title: 'Select a local project folder',
      });
      if (selection.canceled) return { status: 'CANCELLED' };
      const selectedPath = selection.filePaths[0];
      if (selection.filePaths.length !== 1 || !selectedPath) {
        return { status: 'ERROR', code: 'INVALID_PATH' };
      }
      return manager.registerSelectedFolder(selectedPath, parsed.value);
    },
    list(event) {
      assertTrusted(event);
      return manager.getState();
    },
    async disconnect(event, input) {
      assertTrusted(event);
      if (!validDisconnectInput(input))
        throw new Error('VALIDATION_ERROR: invalid disconnect request');
      const { workspaceId, projectId } = input;
      if (!(await manager.revokeProject(workspaceId, projectId))) {
        throw new Error('NOT_FOUND: project is not registered in this workspace');
      }
      knowledge?.invalidate(workspaceId, projectId);
      crossRepository?.invalidateProject(workspaceId, projectId);
      return manager.getState();
    },
    async reconnect(event, input) {
      assertTrusted(event);
      if (!validProjectInput(input)) throw new Error('VALIDATION_ERROR: invalid reconnect request');
      return manager.reconnectProject(input.workspaceId, input.projectId);
    },
    async observe(event, input) {
      assertTrusted(event);
      if (!observations) throw new Error('NOT_CONFIGURED: observation service unavailable');
      if (!validObservationInput(input))
        throw new Error('VALIDATION_ERROR: invalid observation request');
      const result = await observations.observe(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
        undefined,
        input.maxDepth,
      );
      crossRepository?.registerObservation(result);
      return result;
    },
    async discoverStructure(event, input) {
      assertTrusted(event);
      if (!structures) throw new Error('NOT_CONFIGURED: structure discovery unavailable');
      if (!validStructureInput(input))
        throw new Error('VALIDATION_ERROR: invalid structure discovery request');
      return structures.discover(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
        undefined,
        input.maxDepth,
      );
    },
    async authorizeSourceAnalysis(event, input) {
      assertTrusted(event);
      if (!sourceAnalysis) throw new Error('NOT_CONFIGURED: source analysis unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid source analysis authorization request');
      return sourceAnalysis.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    async analyzeSymbols(event, input) {
      assertTrusted(event);
      if (!sourceAnalysis) throw new Error('NOT_CONFIGURED: source analysis unavailable');
      if (!validSourceAnalysisInput(input))
        throw new Error('VALIDATION_ERROR: invalid symbol analysis request');
      return sourceAnalysis.analyze(input.authorizationId, input.entryIds);
    },
    async authorizeDependencyAnalysis(event, input) {
      assertTrusted(event);
      if (!dependencies) throw new Error('NOT_CONFIGURED: dependency analysis unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid dependency analysis authorization request');
      return dependencies.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    async analyzeDependencies(event, input) {
      assertTrusted(event);
      if (!dependencies) throw new Error('NOT_CONFIGURED: dependency analysis unavailable');
      if (!validSourceAnalysisInput(input))
        throw new Error('VALIDATION_ERROR: invalid dependency analysis request');
      const result = await dependencies.analyze(input.authorizationId, input.entryIds);
      crossRepository?.registerDependencies(result);
      return result;
    },
    async authorizeApplicationAnalysis(event, input) {
      assertTrusted(event);
      if (!applications) throw new Error('NOT_CONFIGURED: application analysis unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid application analysis authorization request');
      return applications.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    async analyzeApplication(event, input) {
      assertTrusted(event);
      if (!applications) throw new Error('NOT_CONFIGURED: application analysis unavailable');
      if (!validSourceAnalysisInput(input))
        throw new Error('VALIDATION_ERROR: invalid application analysis request');
      return applications.analyze(input.authorizationId, input.entryIds);
    },
    async authorizeDataBoundaries(event, input) {
      assertTrusted(event);
      if (!dataBoundaries) throw new Error('NOT_CONFIGURED: data boundaries analysis unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid data boundaries authorization request');
      return dataBoundaries.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    async analyzeDataBoundaries(event, input) {
      assertTrusted(event);
      if (!dataBoundaries) throw new Error('NOT_CONFIGURED: data boundaries analysis unavailable');
      if (!validSourceAnalysisInput(input))
        throw new Error('VALIDATION_ERROR: invalid data boundaries analysis request');
      return dataBoundaries.analyze(input.authorizationId, input.entryIds);
    },
    async authorizeConfigurationRules(event, input) {
      assertTrusted(event);
      if (!configurationRules)
        throw new Error('NOT_CONFIGURED: configuration and rules analysis unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid configuration and rules authorization request');
      return configurationRules.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    async analyzeConfigurationRules(event, input) {
      assertTrusted(event);
      if (!configurationRules)
        throw new Error('NOT_CONFIGURED: configuration and rules analysis unavailable');
      if (!validSourceAnalysisInput(input))
        throw new Error('VALIDATION_ERROR: invalid configuration and rules analysis request');
      return configurationRules.analyze(input.authorizationId, input.entryIds);
    },
    async updateKnowledge(event, input) {
      assertTrusted(event);
      if (!knowledge) throw new Error('NOT_CONFIGURED: incremental knowledge unavailable');
      if (!validSourceAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid incremental knowledge request');
      return knowledge.update(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
      );
    },
    getKnowledgeStatus(event, input) {
      assertTrusted(event);
      if (!knowledge) throw new Error('NOT_CONFIGURED: incremental knowledge unavailable');
      if (!validProjectInput(input))
        throw new Error('VALIDATION_ERROR: invalid incremental knowledge status request');
      return knowledge.getStatus(input.workspaceId, input.projectId);
    },
    async authorizeMultiBatch(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validMultiBatchAuthorizationInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch authorization request');
      return multiBatch.authorize(
        input.grantId,
        manager.getSessionId(),
        input.workspaceId,
        input.projectId,
        input.plan,
      );
    },
    startMultiBatch(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validJobInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch start request');
      return multiBatch.start(input.jobId);
    },
    getMultiBatchStatus(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validJobInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch status request');
      return multiBatch.getStatus(input.jobId);
    },
    resumeMultiBatch(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validJobInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch resume request');
      return multiBatch.resume(input.jobId);
    },
    cancelMultiBatch(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validJobInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch cancel request');
      return multiBatch.cancel(input.jobId);
    },
    revokeMultiBatch(event, input) {
      assertTrusted(event);
      if (!multiBatch || !validJobInput(input))
        throw new Error('VALIDATION_ERROR: invalid multi-batch revoke request');
      return multiBatch.revoke(input.jobId);
    },
    listCrossRepositoryEvidence(event, input) {
      assertTrusted(event);
      if (!crossRepository)
        throw new Error('NOT_CONFIGURED: cross-repository evidence unavailable');
      if (!validProjectInput(input))
        throw new Error('VALIDATION_ERROR: invalid cross-repository evidence request');
      return crossRepository.list(input.workspaceId, input.projectId);
    },
    coreStatus(event) {
      assertTrusted(event);
      if (!coreEngine) throw new Error('NOT_CONFIGURED: core-engine unavailable');
      return coreEngine.getStatus();
    },
  };
}

export function isTrustedRendererOrigin(
  url: string,
  developmentUrl: string | undefined,
  productionFileUrl: string,
): boolean {
  if (url === productionFileUrl) return true;
  if (!developmentUrl) return false;
  try {
    const expected = new URL(developmentUrl);
    const actual = new URL(url);
    return expected.origin === actual.origin && actual.protocol === 'http:';
  } catch {
    return false;
  }
}

export type { WorkspaceSelectionRequest };
