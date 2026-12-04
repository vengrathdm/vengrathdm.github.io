import type { VNovelProject } from "./types";

const DB_NAME = "vnovel-maker";
const DB_VERSION = 1;
const PROJECT_STORE = "projects";
const ASSET_STORE = "assets";
const ACTIVE_PROJECT_KEY = "active-project";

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
  });
}

export async function saveProjectLocally(project: VNovelProject): Promise<void> {
  await requestValue(PROJECT_STORE, "readwrite", store =>
    store.put({ key: ACTIVE_PROJECT_KEY, project, savedAt: new Date().toISOString() })
  );
}

export async function loadProjectLocally(): Promise<VNovelProject | undefined> {
  const record = await requestValue<{ project: VNovelProject } | undefined>(
    PROJECT_STORE, "readonly", store => store.get(ACTIVE_PROJECT_KEY)
  );
  return record?.project;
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
