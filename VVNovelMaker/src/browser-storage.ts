import type { VNovelProject } from "./types";
import type { RuntimeSnapshot } from "./runtime-snapshot";

const DB_NAME = "vnovel-maker";
const DB_VERSION = 3;
const PROJECT_STORE = "projects";
const ASSET_STORE = "assets";
const META_STORE = "meta";
const RECOVERY_STORE = "recovery";
const RUNTIME_SAVE_STORE = "runtime-saves";
const LEGACY_ACTIVE_KEY = "active-project";
const LAST_OPENED_KEY = "last-opened-project";

export interface StoredProjectSummary {
  projectId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}
interface ProjectRecord { key: string; project: VNovelProject; createdAt: string; updatedAt: string; }
interface AssetRecord { id: string; projectId?: string; blob: Blob; name: string; }
interface RecoveryRecord { key: string; project: VNovelProject; savedAt: string; }
interface RuntimeSaveRecord { key: string; projectId: string; slotId: string; snapshot: RuntimeSnapshot; savedAt: string; }
export interface RuntimeSaveSlotSummary { slotId: string; savedAt: string; }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECT_STORE)) db.createObjectStore(PROJECT_STORE, { keyPath: "key" });
      if (!db.objectStoreNames.contains(ASSET_STORE)) db.createObjectStore(ASSET_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "key" });
      if (!db.objectStoreNames.contains(RECOVERY_STORE)) db.createObjectStore(RECOVERY_STORE, { keyPath: "key" });
      if (!db.objectStoreNames.contains(RUNTIME_SAVE_STORE)) db.createObjectStore(RUNTIME_SAVE_STORE, { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open local project storage"));
    request.onblocked = () => reject(new Error("Local project storage upgrade is blocked by another open tab"));
  });
}

function projectContentChanged(previous: VNovelProject, next: VNovelProject): boolean {
  return JSON.stringify({ ...previous, updatedAt: undefined }) !== JSON.stringify({ ...next, updatedAt: undefined });
}

function storageError(error: unknown): Error {
  if (error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
    return new Error("Browser storage is full. Export a project backup or free browser storage space, then try again.");
  }
  if (error instanceof DOMException && error.name === "SecurityError") {
    return new Error("The browser blocked local storage. Check site permissions and privacy settings.");
  }
  return error instanceof Error ? error : new Error("Local project storage operation failed");
}

async function requestValue<T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown, value?: T) => {
      if (settled) return;
      settled = true;
      db.close();
      if (error) reject(storageError(error)); else resolve(value as T);
    };
    try {
      const tx = db.transaction(storeName, mode);
      const request = action(tx.objectStore(storeName));
      request.onsuccess = () => finish(undefined, request.result);
      request.onerror = () => finish(request.error);
      tx.onabort = () => finish(tx.error ?? new Error("Local storage transaction aborted"));
      tx.onerror = () => finish(tx.error ?? new Error("Local storage transaction failed"));
    } catch (error) { finish(error); }
  });
}

export async function markProjectOpened(projectId: string): Promise<void> {
  await requestValue(META_STORE, "readwrite", store => store.put({ key: LAST_OPENED_KEY, projectId, openedAt: new Date().toISOString() }));
}
export async function getLastOpenedProjectId(): Promise<string | undefined> {
  const record = await requestValue<{ projectId?: string } | undefined>(META_STORE, "readonly", store => store.get(LAST_OPENED_KEY));
  return record?.projectId;
}

export async function saveProjectLocally(project: VNovelProject, options: { checkpoint?: boolean } = {}): Promise<void> {
  const projectId = project.projectId || crypto.randomUUID();
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true; db.close();
      if (error) reject(storageError(error)); else resolve();
    };
    try {
      const tx = db.transaction([PROJECT_STORE, RECOVERY_STORE], "readwrite");
      const projects = tx.objectStore(PROJECT_STORE);
      const previousRequest = projects.get(projectId);
      previousRequest.onsuccess = () => {
        const previous = previousRequest.result as ProjectRecord | undefined;
        const now = new Date().toISOString();
        const createdAt = project.createdAt || previous?.createdAt || now;
        const normalized: VNovelProject = { ...project, projectId, createdAt, updatedAt: now };
        if (options.checkpoint !== false && previous?.project && projectContentChanged(previous.project, normalized)) {
          tx.objectStore(RECOVERY_STORE).put({ key: projectId, project: previous.project, savedAt: now } satisfies RecoveryRecord);
        }
        projects.put({ key: projectId, project: normalized, createdAt, updatedAt: now } satisfies ProjectRecord);
      };
      previousRequest.onerror = () => tx.abort();
      tx.oncomplete = () => finish();
      tx.onabort = () => finish(tx.error ?? new Error("Project save was aborted"));
      tx.onerror = () => finish(tx.error ?? new Error("Project save failed"));
    } catch (error) { finish(error); }
  });
}

async function migrateLegacyActiveProject(): Promise<void> {
  const legacy = await requestValue<ProjectRecord | undefined>(PROJECT_STORE, "readonly", store => store.get(LEGACY_ACTIVE_KEY));
  if (!legacy?.project) return;
  const now = new Date().toISOString();
  const projectId = legacy.project.projectId || crypto.randomUUID();
  const createdAt = legacy.project.createdAt || legacy.createdAt || legacy.updatedAt || now;
  const project: VNovelProject = { ...legacy.project, projectId, createdAt, updatedAt: legacy.updatedAt || now };
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROJECT_STORE, "readwrite");
    tx.objectStore(PROJECT_STORE).put({ key: projectId, project, createdAt, updatedAt: legacy.updatedAt || now } satisfies ProjectRecord);
    tx.objectStore(PROJECT_STORE).delete(LEGACY_ACTIVE_KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(storageError(tx.error ?? new Error("Legacy project migration failed"))); };
    tx.onerror = () => { db.close(); reject(storageError(tx.error ?? new Error("Legacy project migration failed"))); };
  });
}

export async function listProjectsLocally(): Promise<StoredProjectSummary[]> {
  await migrateLegacyActiveProject();
  const records = await requestValue<ProjectRecord[]>(PROJECT_STORE, "readonly", store => store.getAll());
  return records.filter(record => record.key !== LEGACY_ACTIVE_KEY && Boolean(record.project?.projectId))
    .map(record => ({ projectId: record.project.projectId as string, name: record.project.name,
      createdAt: record.createdAt || record.project.createdAt || record.updatedAt,
      updatedAt: record.updatedAt || record.project.updatedAt || record.createdAt }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadProjectById(projectId: string): Promise<VNovelProject | undefined> {
  const record = await requestValue<ProjectRecord | undefined>(PROJECT_STORE, "readonly", store => store.get(projectId));
  return record?.project;
}
export async function loadRecoveryProject(projectId: string): Promise<{ project: VNovelProject; savedAt: string } | undefined> {
  const record = await requestValue<RecoveryRecord | undefined>(RECOVERY_STORE, "readonly", store => store.get(projectId));
  return record ? { project: record.project, savedAt: record.savedAt } : undefined;
}
export async function clearRecoveryProject(projectId: string): Promise<void> {
  await requestValue(RECOVERY_STORE, "readwrite", store => store.delete(projectId));
}

/** Compatibility fallback for installations without a last-opened marker. */
export async function loadProjectLocally(): Promise<VNovelProject | undefined> {
  await migrateLegacyActiveProject();
  const lastOpenedId = await getLastOpenedProjectId();
  if (lastOpenedId) {
    const lastOpened = await loadProjectById(lastOpenedId);
    if (lastOpened) return lastOpened;
  }
  const records = await requestValue<ProjectRecord[]>(PROJECT_STORE, "readonly", store => store.getAll());
  return records.filter(record => record.key !== LEGACY_ACTIVE_KEY && record.project)
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))[0]?.project;
}

export async function deleteProjectLocally(projectId: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([PROJECT_STORE, ASSET_STORE, META_STORE, RECOVERY_STORE, RUNTIME_SAVE_STORE], "readwrite");
    tx.objectStore(PROJECT_STORE).delete(projectId);
    tx.objectStore(RECOVERY_STORE).delete(projectId);
    const marker = tx.objectStore(META_STORE).get(LAST_OPENED_KEY);
    marker.onsuccess = () => { if ((marker.result as { projectId?: string } | undefined)?.projectId === projectId) tx.objectStore(META_STORE).delete(LAST_OPENED_KEY); };
    const saves = tx.objectStore(RUNTIME_SAVE_STORE).openCursor();
    saves.onsuccess = () => {
      const cursor = saves.result;
      if (!cursor) return;
      if ((cursor.value as RuntimeSaveRecord).projectId === projectId) cursor.delete();
      cursor.continue();
    };
    const assets = tx.objectStore(ASSET_STORE).openCursor();
    assets.onsuccess = () => {
      const cursor = assets.result;
      if (!cursor) return;
      if ((cursor.value as AssetRecord).projectId === projectId) cursor.delete();
      cursor.continue();
    };
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(storageError(tx.error ?? new Error("Project deletion failed"))); };
    tx.onerror = () => { db.close(); reject(storageError(tx.error ?? new Error("Project deletion failed"))); };
  });
}

export async function saveAssetBlob(id: string, file: Blob, projectId?: string): Promise<void> {
  await requestValue(ASSET_STORE, "readwrite", store =>
    store.put({ id, projectId, blob: file, name: file instanceof File ? file.name : id } satisfies AssetRecord)
  );
}
export async function saveRuntimeSnapshotLocally(projectId: string, slotId: string, snapshot: RuntimeSnapshot): Promise<void> {
  if (!projectId.trim() || !slotId.trim()) throw new Error("Runtime save requires a project and slot ID");
  const savedAt = snapshot.savedAt;
  await requestValue(RUNTIME_SAVE_STORE, "readwrite", store =>
    store.put({ key: `${projectId}::${slotId}`, projectId, slotId, snapshot, savedAt } satisfies RuntimeSaveRecord)
  );
}
export async function loadRuntimeSnapshotLocally(projectId: string, slotId: string): Promise<RuntimeSnapshot | undefined> {
  const record = await requestValue<RuntimeSaveRecord | undefined>(RUNTIME_SAVE_STORE, "readonly", store => store.get(`${projectId}::${slotId}`));
  return record?.projectId === projectId ? record.snapshot : undefined;
}
export async function listRuntimeSaveSlots(projectId: string): Promise<RuntimeSaveSlotSummary[]> {
  const records = await requestValue<RuntimeSaveRecord[]>(RUNTIME_SAVE_STORE, "readonly", store => store.getAll());
  return records.filter(record => record.projectId === projectId)
    .map(record => ({ slotId: record.slotId, savedAt: record.savedAt }))
    .sort((a, b) => a.slotId.localeCompare(b.slotId));
}
export async function getAssetBlob(id: string, projectId?: string): Promise<Blob | undefined> {
  const record = await requestValue<AssetRecord | undefined>(ASSET_STORE, "readonly", store => store.get(id));
  if (record?.projectId && projectId && record.projectId !== projectId) return undefined;
  return record?.blob;
}
export async function getStorageUsage(): Promise<{ usage?: number; quota?: number }> {
  if (!navigator.storage?.estimate) return {};
  const estimate = await navigator.storage.estimate();
  return { usage: estimate.usage, quota: estimate.quota };
}
export function downloadProjectJson(project: VNovelProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${project.name.trim().replace(/[^a-z0-9-_]+/gi, "-") || "vnovel-project"}.vnovel.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export interface ProjectBundleAsset { id: string; name: string; blob: Blob; }
export async function saveProjectBundleLocally(project: VNovelProject, assets: ProjectBundleAsset[]): Promise<void> {
  const projectId = project.projectId || crypto.randomUUID();
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true; db.close();
      if (error) reject(storageError(error)); else resolve();
    };
    try {
      const tx = db.transaction([PROJECT_STORE, RECOVERY_STORE, ASSET_STORE], "readwrite");
      const projects = tx.objectStore(PROJECT_STORE);
      const previousRequest = projects.get(projectId);
      previousRequest.onsuccess = () => {
        const previous = previousRequest.result as ProjectRecord | undefined;
        const now = new Date().toISOString();
        const createdAt = project.createdAt || previous?.createdAt || now;
        const normalized: VNovelProject = { ...project, projectId, createdAt, updatedAt: now };
        if (previous?.project && JSON.stringify(previous.project) !== JSON.stringify(normalized)) {
          tx.objectStore(RECOVERY_STORE).put({ key: projectId, project: previous.project, savedAt: now } satisfies RecoveryRecord);
        }
        for (const asset of assets) {
          tx.objectStore(ASSET_STORE).put({ id: asset.id, projectId, blob: asset.blob, name: asset.name } satisfies AssetRecord);
        }
        projects.put({ key: projectId, project: normalized, createdAt, updatedAt: now } satisfies ProjectRecord);
      };
      previousRequest.onerror = () => tx.abort();
      tx.oncomplete = () => finish();
      tx.onabort = () => finish(tx.error ?? new Error("Project bundle import was aborted"));
      tx.onerror = () => finish(tx.error ?? new Error("Project bundle import failed"));
    } catch (error) { finish(error); }
  });
}
