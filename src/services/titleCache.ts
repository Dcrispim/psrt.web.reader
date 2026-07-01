import type { TitleDetail } from '../api/mirrorContract';
import { dbGet, dbPut, STORES } from './db';

export interface CachedTitle {
  detail: TitleDetail;
  cachedAt: number;
}

function keyFor(sku: string, page: number): string {
  return `${sku}::${page}`;
}

export async function getCachedTitle(sku: string, page: number): Promise<TitleDetail | null> {
  const cached = await dbGet<CachedTitle>(STORES.title, keyFor(sku, page));
  return cached?.detail ?? null;
}

export function putCachedTitle(sku: string, page: number, detail: TitleDetail): Promise<void> {
  return dbPut<CachedTitle>(STORES.title, keyFor(sku, page), { detail, cachedAt: Date.now() });
}
