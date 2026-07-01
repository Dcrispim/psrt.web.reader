import { dbGet, dbPut, STORES } from './db';

interface CachedChapter {
  text: string;
  cachedAt: number;
}

function keyFor(sku: string, chapter: string): string {
  return `${sku}/${chapter}`;
}

export async function getCachedChapter(sku: string, chapter: string): Promise<string | null> {
  const cached = await dbGet<CachedChapter>(STORES.chapters, keyFor(sku, chapter));
  return cached?.text ?? null;
}

export function putCachedChapter(sku: string, chapter: string, text: string): Promise<void> {
  return dbPut<CachedChapter>(STORES.chapters, keyFor(sku, chapter), { text, cachedAt: Date.now() });
}
