// The player's files for each terminal mission, kept in IndexedDB so a reload
// or a trip to another mission doesn't lose their work. Each entry is the
// home folder and /srv as a base64 .tar.gz, usually a few kilobytes. Storage can be
// unavailable (private windows, blocked site data); then work simply lasts
// until the page closes.
const DB = "outpost-relay";
const STORE = "workspaces";

interface Workspace {
  home: string;
  reviewRound?: number;
  at: string;
}

let opening: Promise<IDBDatabase | null> | null = null;
const unsaved = new Map<string, Workspace>();

function database(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return opening;
}

async function transact<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await database();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const transaction = db.transaction(STORE, mode);
      const request = act(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function loadWorkspace(missionId: string, reviewRound?: number): Promise<string | null> {
  const entry = unsaved.get(missionId) ?? await transact<Workspace | undefined>("readonly", (store) => store.get(missionId));
  // Keep only the latest workspace per variant. An unfinished review resumes,
  // but its completed files cannot pass the next rotation automatically.
  return entry && entry.reviewRound === reviewRound ? entry.home : null;
}

// False means the files will only be available until the page closes.
export async function saveWorkspace(missionId: string, home: string, reviewRound?: number): Promise<boolean> {
  const entry: Workspace = { home, reviewRound, at: new Date().toISOString() };
  const key = await transact("readwrite", (store) => store.put(entry, missionId));
  if (key === undefined) unsaved.set(missionId, entry);
  else unsaved.delete(missionId);
  return key !== undefined;
}

export async function clearWorkspace(missionId: string): Promise<void> {
  unsaved.delete(missionId);
  await transact("readwrite", (store) => store.delete(missionId));
}

// Erasing progress removes every saved workspace and project checkpoint, so a
// new player never inherits the previous player's files.
export async function clearAllWorkspaces(): Promise<void> {
  unsaved.clear();
  await transact("readwrite", (store) => store.clear());
}
