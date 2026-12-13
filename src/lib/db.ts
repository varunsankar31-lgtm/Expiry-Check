import type { LibraryItem, VerdictStatus } from '../types';

const DB_NAME = 'expiry-check-db';
const DB_VERSION = 3;
const STORE_NAME = 'items';

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (cachedDbPromise) {
    return cachedDbPromise;
  }

  cachedDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      cachedDbPromise = null;
      reject(new Error('IndexedDB is unavailable in this browser'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => {
        cachedDbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error ?? new Error('Could not open IndexedDB'));
    };
  });

  return cachedDbPromise;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeRecord(raw: LibraryItem & { safe?: boolean }): LibraryItem {
  const status: VerdictStatus =
    raw.status === 'ok' || raw.status === 'expired' || raw.status === 'unverified'
      ? raw.status
      : raw.safe === false
        ? 'expired'
        : 'ok';

  return {
    id: raw.id,
    productName: (raw.productName || 'Scanned Product').trim(),
    validUntil: (raw.validUntil || '').trim(),
    status,
    safe: status === 'ok',
    isDemo: Boolean(raw.isDemo),
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  };
}

export async function getAllLibraryItems(): Promise<LibraryItem[]> {
  const db = await openDatabase();

  const allRecords = await new Promise<LibraryItem[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const items = (req.result as LibraryItem[]).map(normalizeRecord);
      resolve(items);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read library'));
  });

  // Automatically purge any leftover demo items so only real user scans remain
  const demoIds = allRecords.filter((item) => item.isDemo).map((item) => item.id);
  if (demoIds.length > 0) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      demoIds.forEach((id) => store.delete(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clean demo items'));
    });
  }

  return allRecords
    .filter((item) => !item.isDemo)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveScannedItem(input: {
  productName: string;
  validUntil: string;
  status: VerdictStatus;
}): Promise<LibraryItem> {
  const db = await openDatabase();
  const newItem: LibraryItem = {
    id: generateId(),
    productName: input.productName.trim() || 'Scanned Product',
    validUntil: input.validUntil.trim(),
    status: input.status,
    safe: input.status === 'ok',
    isDemo: false,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(newItem);
    tx.oncomplete = () => resolve(newItem);
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save item'));
  });
}

export async function renameLibraryItem(id: string, nextName: string): Promise<void> {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const existing = getReq.result as LibraryItem | undefined;
      if (existing) {
        store.put({ ...existing, productName: trimmed });
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to rename item'));
  });
}

export async function deleteLibraryItem(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete item'));
  });
}

export async function clearAllLibraryItems(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear library'));
  });
}
