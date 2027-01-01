/**
 * IndexedDB temporary offline draft store for unsaved code and notes.
 * Never stores authentication secrets; cleared on sign-out.
 */

const DB_NAME = "algobyte_offline_drafts";
const STORE_NAME = "drafts";

export interface OfflineDraft {
  key: string; // e.g. "solution:<questionId>" or "note:<questionId>"
  payload: unknown;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveOfflineDraft(key: string, payload: unknown) {
  const db = await openDb();
  if (!db) return;
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put({ key, payload, updatedAt: Date.now() });
}

export async function getOfflineDraft(key: string): Promise<OfflineDraft | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as OfflineDraft) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function clearOfflineDraft(key: string) {
  const db = await openDb();
  if (!db) return;
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).delete(key);
}

export async function clearAllOfflineDrafts() {
  const db = await openDb();
  if (!db) return;
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).clear();
}
