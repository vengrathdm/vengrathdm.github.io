import { app, BrowserWindow, dialog, ipcMain } from "electron";
import path from "node:path";
import fs from "node:fs/promises";

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1050,
    minHeight: 700,
    backgroundColor: "#11131a",
    title: "Vengrath's VNovel Maker",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  if (isDev) win.loadURL("http://localhost:5173");
  else win.loadFile(path.join(__dirname, "../dist/index.html"));
}

ipcMain.handle("project:save", async (_event, project: unknown) => {
  const result = await dialog.showSaveDialog({
    title: "Save VNovel project",
    defaultPath: "My Visual Novel.vnovel.json",
    filters: [{ name: "VNovel Project", extensions: ["json"] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  await fs.writeFile(result.filePath, JSON.stringify(project, null, 2), "utf8");
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle("project:open", async () => {
  const result = await dialog.showOpenDialog({
    title: "Open VNovel project",
    properties: ["openFile"],
    filters: [{ name: "VNovel Project", extensions: ["json"] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const raw = await fs.readFile(result.filePaths[0], "utf8");
  return { canceled: false, filePath: result.filePaths[0], project: JSON.parse(raw) };
});

ipcMain.handle("asset:import", async () => {
  const result = await dialog.showOpenDialog({
    title: "Import assets",
    properties: ["openFile", "multiSelections"],
    filters: [{ name: "Images and audio", extensions: ["png", "jpg", "jpeg", "webp", "gif", "mp3", "ogg", "wav", "mp4", "webm"] }]
  });
  if (result.canceled) return [];
  return result.filePaths.map((filePath) => ({
    name: path.basename(filePath),
    path: filePath,
    extension: path.extname(filePath).slice(1).toLowerCase()
  }));
});

app.whenReady().then(() => {
  ipcMain.handle("app:version", () => app.getVersion());
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
