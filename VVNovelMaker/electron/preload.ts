import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("vnovel", {
  saveProject: (project: unknown) => ipcRenderer.invoke("project:save", project),
  openProject: () => ipcRenderer.invoke("project:open"),
  importAssets: () => ipcRenderer.invoke("asset:import"),
  appVersion: () => ipcRenderer.invoke("app:version")
});
