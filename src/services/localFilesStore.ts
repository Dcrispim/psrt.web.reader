import { dbDelete, dbGet, dbGetAll, dbPut, STORES } from './db';

export interface LocalFile {
  id: string;
  name: string;
  text: string;
  savedAt: number;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function saveLocalFile(name: string, text: string): Promise<LocalFile> {
  const file: LocalFile = { id: newId(), name, text, savedAt: Date.now() };
  await dbPut<LocalFile>(STORES.localFiles, file.id, file);
  return file;
}

export function getLocalFile(id: string): Promise<LocalFile | null> {
  return dbGet<LocalFile>(STORES.localFiles, id);
}

export function deleteLocalFile(id: string): Promise<void> {
  return dbDelete(STORES.localFiles, id);
}

export async function listLocalFiles(limit = 20): Promise<LocalFile[]> {
  const all = await dbGetAll<LocalFile>(STORES.localFiles);
  return all
    .map((entry) => entry.value)
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, limit);
}
