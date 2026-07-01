import type { Section } from '../api/mirrorContract';
import { dbGet, dbPut, STORES } from './db';

const KEY = 'library';

export interface CachedLibrary {
  sections: Section[];
  cachedAt: number;
}

export function getCachedLibrary(): Promise<CachedLibrary | null> {
  return dbGet<CachedLibrary>(STORES.library, KEY);
}

export function putCachedLibrary(sections: Section[]): Promise<void> {
  return dbPut<CachedLibrary>(STORES.library, KEY, { sections, cachedAt: Date.now() });
}

/** Heuristic used to decide whether cached data is enough for a first paint. */
export function hasEnoughLibraryItems(cached: CachedLibrary | null): boolean {
  if (!cached) return false;
  return cached.sections.some((section) => section.items.length > 0);
}
