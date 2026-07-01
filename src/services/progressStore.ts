import { dbGetAll, dbPut, STORES } from './db';

export interface ReadingProgress {
  sku: string;
  chapter: string;
  title: string;
  coverUrl: string;
  updatedAt: number;
}

export function putProgress(entry: Omit<ReadingProgress, 'updatedAt'>): Promise<void> {
  return dbPut<ReadingProgress>(STORES.progress, entry.sku, {
    ...entry,
    updatedAt: Date.now(),
  });
}

export async function listRecentProgress(limit = 10): Promise<ReadingProgress[]> {
  const all = await dbGetAll<ReadingProgress>(STORES.progress);
  return all
    .map((entry) => entry.value)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit);
}
