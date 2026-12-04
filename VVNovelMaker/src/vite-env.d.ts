/// <reference types="vite/client" />
interface Window {
  vnovel?: {
    saveProject: (project: unknown) => Promise<{ canceled: boolean; filePath?: string }>;
    openProject: () => Promise<{ canceled: boolean; filePath?: string; project?: import("./types").VNovelProject }>;
    importAssets: () => Promise<import("./types").Asset[]>;
    appVersion: () => Promise<string>;
  };
}
