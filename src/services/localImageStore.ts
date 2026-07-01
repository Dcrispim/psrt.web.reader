import { decodeDataUriBytes, hasDataUriPayload } from '../lib/decodeDataUri';

const DB_NAME = 'image-store';
const STORE_NAME = 'sources';
const DB_VERSION = 1;

export type LocalImageValue = string | Blob | File;

/** Encodes expanded paths for safe IndexedDB keys (base64url). */
export function encodeStorageKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return trimmed;

  const bytes = new TextEncoder().encode(trimmed);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function readFromStore(store: IDBObjectStore, storageKey: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const getReq = store.get(storageKey);
    getReq.onsuccess = () => resolve(getReq.result ?? null);
    getReq.onerror = () => reject(getReq.error);
  });
}

function dataUriToBlob(dataUri: string): Blob | null {
  const comma = dataUri.indexOf(',');
  if (comma < 0) return null;

  const meta = dataUri.slice(0, comma);
  if (!meta.includes(';base64')) return null;

  const bytes = decodeDataUriBytes(dataUri);
  if (!bytes) return null;

  const mimeMatch = /^data:([^;,]+)/i.exec(meta);
  const mime = mimeMatch?.[1] ?? 'application/octet-stream';
  return new Blob([bytes], { type: mime });
}

function normalizeStoredImage(result: unknown): LocalImageValue | null {
  if (result == null) return null;
  if (typeof result === 'string' || result instanceof Blob) return result;
  return null;
}

function isDirectImageUrl(value: string): boolean {
  return (
    value.startsWith('data:') ||
    value.startsWith('blob:') ||
    /^https?:\/\//i.test(value)
  );
}

function storedValueToDataUri(value: LocalImageValue): string {
  if (typeof value === 'string') {
    if (isDirectImageUrl(value)) return value;
    return `data:image/png;base64,${value}`;
  }
  return URL.createObjectURL(value);
}

function sourcePayloadToValue(dataUri: string): LocalImageValue | null {
  const trimmed = dataUri.trim();
  if (!trimmed) return null;

  const blob = dataUriToBlob(trimmed);
  if (blob) return blob;

  if (trimmed.startsWith('data:') && hasDataUriPayload(trimmed)) {
    return trimmed;
  }

  return null;
}

function lookupStorageKeys(logicalKey: string): string[] {
  const trimmed = logicalKey.trim();
  const encoded = encodeStorageKey(trimmed);
  const keys = [encoded];
  if (encoded !== trimmed) keys.push(trimmed);
  if (!trimmed.startsWith('source:')) keys.push(`source:${encoded}`, `source:${trimmed}`);
  return keys;
}

/** Stores or replaces an image under a stable encoded key (no versioning). */
export async function putLocalImage(key: string, value: LocalImageValue): Promise<void> {
  const storageKey = encodeStorageKey(key);
  const db = await openImageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, storageKey);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

/** Batch write in a single transaction (avoids parallel open/close races). */
export async function putManySourceDataUris(
  entries: Array<{ key: string; dataUri: string }>,
): Promise<void> {
  const prepared = entries
    .map(({ key, dataUri }) => {
      const value = sourcePayloadToValue(dataUri);
      if (!value) return null;
      return { storageKey: encodeStorageKey(key), value };
    })
    .filter((entry): entry is { storageKey: string; value: LocalImageValue } => entry != null);

  if (prepared.length === 0) return;

  const db = await openImageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const { storageKey, value } of prepared) {
      store.put(value, storageKey);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalImage(key: string): Promise<LocalImageValue | null> {
  if (typeof indexedDB === 'undefined') return null;

  const db = await openImageDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);

    let result: unknown = null;
    for (const storageKey of lookupStorageKeys(key)) {
      result = await readFromStore(store, storageKey);
      if (result != null) break;
    }

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return normalizeStoredImage(result);
  } finally {
    db.close();
  }
}

export async function getLocalImageDataUri(key: string): Promise<string> {
  const stored = await getLocalImage(key);
  if (!stored) return '';
  return storedValueToDataUri(stored);
}

export function localRefFromKey(key: string): string {
  return `@local:${key.trim()}`;
}

export function localKeyFromRef(ref: string): string | null {
  const trimmed = ref.trim();
  if (!trimmed.startsWith('@local:')) return null;
  const key = trimmed.slice(7).trim();
  return key || null;
}
