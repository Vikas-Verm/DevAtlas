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
    };
  }
}
