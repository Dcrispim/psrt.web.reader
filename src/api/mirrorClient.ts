import type {
  AssetResolution,
  CategoriesResponse,
  LibraryResponse,
  TitleDetail,
} from './mirrorContract';

export class MirrorHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'MirrorHttpError';
  }
}

function withTimeout(timeoutMs: number): { signal: AbortSignal; clear: () => void } {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return { signal: ctrl.signal, clear: () => clearTimeout(timer) };
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, '')}${path}`;
}

async function getJson<T>(url: string, timeoutMs: number): Promise<T> {
  const { signal, clear } = withTimeout(timeoutMs);
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new MirrorHttpError(res.statusText, res.status);
    return (await res.json()) as T;
  } finally {
    clear();
  }
}

/** `GET /health` — 204 No Content, no auth, no version prefix (§6.2). */
export async function checkHealth(baseUrl: string, timeoutMs = 2500): Promise<boolean> {
  const { signal, clear } = withTimeout(timeoutMs);
  try {
    const res = await fetch(joinUrl(baseUrl, '/health'), { signal });
    return res.status === 204;
  } catch {
    return false;
  } finally {
    clear();
  }
}

export function getLibrary(baseUrl: string, timeoutMs = 6000): Promise<LibraryResponse> {
  return getJson<LibraryResponse>(joinUrl(baseUrl, '/v1/library'), timeoutMs);
}

export function getCategories(baseUrl: string, timeoutMs = 6000): Promise<CategoriesResponse> {
  return getJson<CategoriesResponse>(joinUrl(baseUrl, '/v1/categories'), timeoutMs);
}

export function getTitle(
  baseUrl: string,
  sku: string,
  page = 1,
  timeoutMs = 6000,
): Promise<TitleDetail> {
  const url = `${joinUrl(baseUrl, `/v1/title/${encodeURIComponent(sku)}`)}?page=${page}`;
  return getJson<TitleDetail>(url, timeoutMs);
}

/** `GET /v1/title/<sku>/<chap>` — raw `.psrt` text, not JSON. */
export async function getChapter(
  baseUrl: string,
  sku: string,
  chapter: string,
  timeoutMs = 10000,
): Promise<string> {
  const { signal, clear } = withTimeout(timeoutMs);
  try {
    const url = joinUrl(
      baseUrl,
      `/v1/title/${encodeURIComponent(sku)}/${encodeURIComponent(chapter)}`,
    );
    const res = await fetch(url, { signal });
    if (!res.ok) throw new MirrorHttpError(res.statusText, res.status);
    return await res.text();
  } finally {
    clear();
  }
}

export function resolveAsset(
  baseUrl: string,
  sku: string,
  chapter: string,
  page: string,
  timeoutMs = 6000,
): Promise<AssetResolution> {
  const url = joinUrl(
    baseUrl,
    `/v1/title/${encodeURIComponent(sku)}/${encodeURIComponent(chapter)}/${encodeURIComponent(page)}`,
  );
  return getJson<AssetResolution>(url, timeoutMs);
}
