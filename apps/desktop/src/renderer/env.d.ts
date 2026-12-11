export {};
declare global {
  interface Window {
    devatlas: {
      getMetadata: () => Promise<{
        name: string;
        version: string;
        aiEnabled: boolean;
        jiraConnected: boolean;
        coreEngine: {
          state: 'STARTING' | 'READY' | 'FAILED' | 'STOPPED';
          protocolVersion: string;
          engineVersion?: string;
          pid?: number;
          lastError?: string;
        };
      }>;
      getCoreStatus: () => Promise<{
        state: 'STARTING' | 'READY' | 'FAILED' | 'STOPPED';
        protocolVersion: string;
        engineVersion?: string;
        pid?: number;
        lastError?: string;
      }>;
      selectFolder: (input?: {
        workspaceName?: string;
        projectName?: string;
        role?: string;
      }) => Promise<unknown>;
      listWorkspace: () => Promise<unknown>;
      disconnectProject: (input: { workspaceId: string; projectId: string }) => Promise<unknown>;
      reconnectProject: (input: { workspaceId: string; projectId: string }) => Promise<unknown>;
      observeProject: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
        maxDepth?: 4 | 8 | 12;
      }) => Promise<unknown>;
      discoverStructure: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
        maxDepth: 4 | 8 | 12;
      }) => Promise<unknown>;
      authorizeSourceAnalysis: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      analyzeSymbols: (input: { authorizationId: string; entryIds: string[] }) => Promise<unknown>;
      authorizeDependencyAnalysis: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      analyzeDependencies: (input: {
        authorizationId: string;
        entryIds: string[];
      }) => Promise<unknown>;
      authorizeApplicationAnalysis: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      analyzeApplication: (input: {
        authorizationId: string;
        entryIds: string[];
      }) => Promise<unknown>;
      authorizeDataBoundaries: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      analyzeDataBoundaries: (input: {
        authorizationId: string;
        entryIds: string[];
      }) => Promise<unknown>;
      authorizeConfigurationRules: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      analyzeConfigurationRules: (input: {
        authorizationId: string;
        entryIds: string[];
      }) => Promise<unknown>;
      updateKnowledge: (input: {
        workspaceId: string;
        projectId: string;
        grantId: string;
      }) => Promise<unknown>;
      getKnowledgeStatus: (input: { workspaceId: string; projectId: string }) => Promise<unknown>;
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
      }) => Promise<unknown>;
      startMultiBatch: (input: { jobId: string }) => Promise<unknown>;
      getMultiBatchStatus: (input: { jobId: string }) => Promise<unknown>;
      resumeMultiBatch: (input: { jobId: string }) => Promise<unknown>;
      cancelMultiBatch: (input: { jobId: string }) => Promise<unknown>;
      revokeMultiBatch: (input: { jobId: string }) => Promise<unknown>;
      listCrossRepositoryEvidence: (input: {
        workspaceId: string;
        projectId: string;
      }) => Promise<unknown>;
    };
  }
}
