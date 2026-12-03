export {};
declare global {
  interface Window {
    devatlas: {
      getMetadata: () => Promise<{
        name: string;
        version: string;
        aiEnabled: boolean;
        jiraConnected: boolean;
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
      }) => Promise<unknown>;
    };
  }
}
