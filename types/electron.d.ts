export {};

declare global {
  interface Window {
    electronAPI?: {
      isElectron: true;
      platform: string;
      version: string;
      appVersion: string;

      /* Folder picker */
      selectFolder: () => Promise<string | null>;

      /* Project generator */
      generateProject: (opts: {
        framework: string;
        projectName: string;
        targetDir: string;
      }) => Promise<{ success: boolean; projectPath: string }>;

      onGenerateLog: (
        cb: (data: {
          type: string;
          text: string;
          projectPath?: string;
        }) => void
      ) => () => void;

      offGenerateLog: (cb?: () => void) => void;

      /* Scan project */
      scanProject: (path: string) => Promise<{
        success: boolean;
        tree?: {
          rootPath: string;
          rootName: string;
          files: { relPath: string; content: string; size: number }[];
          folders: string[];
          totalSize: number;
          truncated: boolean;
        };
        error?: string;
      }>;

      /* Open in editor */
      openInVSCode: (path: string) => Promise<{
        success: boolean;
        error?: string;
      }>;

      openInTerminal: (path: string) => Promise<{
        success: boolean;
        error?: string;
      }>;

      /* Utility */
      openExternal: (url: string) => Promise<{ success: boolean }>;

      showNotification: (
        title: string,
        body: string
      ) => Promise<{ success: boolean }>;

      getPathInfo: () => Promise<{
        home: string;
        desktop: string;
        documents: string;
        downloads: string;
        platform: string;
        appVersion: string;
      }>;

      checkCommand: (cmd: string) => Promise<{ available: boolean }>;
    };
  }
}