import type { VNovelProject } from "./types";

const DB_NAME = "vnovel-maker";
const DB_VERSION = 1;
const PROJECT_STORE = "projects";
const ASSET_STORE = "assets";
const LEGACY_ACTIVE_KEY = "active-project";

export interface StoredProjectSummary {
  projectId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface ProjectRecord {
  key: string;
  project: VNovelProject;
  createdAt: string;
  updatedAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECT_STORE)) db.createObjectStore(PROJECT_STORE, { keyPath: "key" });
      if (!db.objectStoreNames.contains(ASSET_STORE)) db.createObjectStore(ASSET_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open local project storage"));
    request.onblocked = () => reject(new Error("Local project storage upgrade is blocked by another open tab"));
  });
}

async function requestValue<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const request = action(tx.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local storage operation failed"));
    tx.onabort = () => reject(tx.error ?? new Error("Local storage transaction aborted"));
    tx.oncomplete = () => db.close();
    tx.onerror = () => reject(tx.error ?? new Error("Local storage transaction failed"));
  });
}

export async function saveProjectLocally(project: VNovelProject): Promise<void> {
  const projectId = project.projectId || LEGACY_ACTIVE_KEY;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROJECT_STORE, "readwrite");
    const store = tx.objectStore(PROJECT_STORE);
    const getRequest = store.get(projectId);
    getRequest.onsuccess = () => {
      const previous = getRequest.result as ProjectRecord | undefined;
      const now = new Date().toISOString();
      const normalizedCreatedAt = project.createdAt || previous?.createdAt || now;
      const normalized: VNovelProject = {
        ...project,
        projectId,
        createdAt: normalizedCreatedAt,
        updatedAt: now
      };
      store.put({
        key: projectId,
        project: normalized,
        createdAt: normalizedCreatedAt,
        updatedAt: now
      } satisfies ProjectRecord);
    };
    getRequest.onerror = () => tx.abort();
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Project save was aborted")); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Project save failed")); };
  });
}

async function migrateLegacyActiveProject(): Promise<void> {
  const legacy = await requestValue<ProjectRecord | undefined>(
    PROJECT_STORE, "readonly", store => store.get(LEGACY_ACTIVE_KEY)
  );
  if (!legacy?.project) return;
  const now = new Date().toISOString();
  const projectId = legacy.project.projectId || crypto.randomUUID();
  const createdAt = legacy.project.createdAt || legacy.createdAt || legacy.updatedAt || now;
  const updatedAt = legacy.updatedAt || now;
  const project: VNovelProject = {
    ...legacy.project,
    projectId,
    createdAt,
    updatedAt
  };
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PROJECT_STORE, "readwrite");
    const store = tx.objectStore(PROJECT_STORE);
    store.put({
      key: projectId,
      project,
      createdAt,
      updatedAt
    } satisfies ProjectRecord);
    store.delete(LEGACY_ACTIVE_KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Legacy project migration failed")); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Legacy project migration failed")); };
  });
}

export async function listProjectsLocally(): Promise<StoredProjectSummary[]> {
  await migrateLegacyActiveProject();
  const records = await requestValue<ProjectRecord[]>(PROJECT_STORE, "readonly", store => store.getAll());
  return records
    .filter(record => record.key !== LEGACY_ACTIVE_KEY && Boolean(record.project?.projectId))
    .map(record => ({
      projectId: record.project.projectId as string,
      name: record.project.name,
      createdAt: record.createdAt || record.project.createdAt || record.updatedAt,
      updatedAt: record.updatedAt || record.project.updatedAt || record.createdAt
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadProjectById(projectId: string): Promise<VNovelProject | undefined> {
  const record = await requestValue<ProjectRecord | undefined>(
    PROJECT_STORE, "readonly", store => store.get(projectId)
  );
  return record?.project;
}

/** Compatibility helper: restores the most recently saved project. */
export async function loadProjectLocally(): Promise<VNovelProject | undefined> {
  await migrateLegacyActiveProject();
  const records = await requestValue<ProjectRecord[]>(PROJECT_STORE, "readonly", store => store.getAll());
  const latest = records
    .filter(record => record.key !== LEGACY_ACTIVE_KEY && record.project)
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))[0];
  return latest?.project;
}

export async function deleteProjectLocally(projectId: string): Promise<void> {
  await requestValue(PROJECT_STORE, "readwrite", store => store.delete(projectId));
}

export async function saveAssetBlob(id: string, file: Blob): Promise<void> {
  await requestValue(ASSET_STORE, "readwrite", store =>
    store.put({ id, blob: file, name: file instanceof File ? file.name : id })
  );
}

export async function getAssetBlob(id: string): Promise<Blob | undefined> {
  const record = await requestValue<{ blob: Blob } | undefined>(
    ASSET_STORE, "readonly", store => store.get(id)
  );
  return record?.blob;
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
