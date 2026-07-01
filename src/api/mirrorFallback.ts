import { loadMirrors, type Mirror } from '../services/mirrorsStore';
import { checkHealth } from './mirrorClient';

const DOWN_TTL_MS = 30_000;
const downSince = new Map<string, number>();

function isKnownDown(url: string): boolean {
  const since = downSince.get(url);
  if (since === undefined) return false;
  if (Date.now() - since > DOWN_TTL_MS) {
    downSince.delete(url);
    return false;
  }
  return true;
}

function markDown(url: string): void {
  downSince.set(url, Date.now());
}

function markUp(url: string): void {
  downSince.delete(url);
}

export function getOrderedMirrors(): Mirror[] {
  return loadMirrors();
}

/** Probes mirrors' `/health` in priority order, returns the first alive one. */
export async function findFirstHealthyMirror(): Promise<Mirror | null> {
  for (const mirror of getOrderedMirrors()) {
    const ok = await checkHealth(mirror.url);
    if (ok) {
      markUp(mirror.url);
      return mirror;
    }
    markDown(mirror.url);
  }
  return null;
}

export class AllMirrorsFailedError extends Error {
  constructor() {
    super('Nenhum mirror respondeu a esta requisição.');
    this.name = 'AllMirrorsFailedError';
  }
}

/**
 * Tries `task` against each configured mirror in priority order, silently
 * skipping ones recently marked down, and falling through to the next mirror
 * on any failure — a mirror passing /health is not a guarantee the real
 * request will succeed (mirror-api.md §6.2), so failures here still fall through.
 */
export async function withMirrorFallback<T>(
  task: (baseUrl: string, mirror: Mirror) => Promise<T>,
): Promise<T> {
  const mirrors = getOrderedMirrors();
  if (mirrors.length === 0) throw new AllMirrorsFailedError();

  const ordered = [...mirrors].sort((a, b) => {
    const aDown = isKnownDown(a.url) ? 1 : 0;
    const bDown = isKnownDown(b.url) ? 1 : 0;
    return aDown - bDown;
  });

  let lastError: unknown;
  for (const mirror of ordered) {
    try {
      const result = await task(mirror.url, mirror);
      markUp(mirror.url);
      return result;
    } catch (e) {
      markDown(mirror.url);
      lastError = e;
    }
  }

  throw lastError instanceof Error ? lastError : new AllMirrorsFailedError();
}
