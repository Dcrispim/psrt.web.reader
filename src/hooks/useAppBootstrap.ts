import { useEffect, useState } from 'react';
import type { Section } from '../api/mirrorContract';
import { getLibrary } from '../api/mirrorClient';
import { findFirstHealthyMirror, getOrderedMirrors, withMirrorFallback } from '../api/mirrorFallback';
import { getCachedLibrary, hasEnoughLibraryItems, putCachedLibrary } from '../services/libraryCache';

export type BootstrapState =
  | { status: 'checking' }
  | { status: 'loader' }
  | { status: 'library'; sections: Section[]; refreshing: boolean };

/**
 * Decides between the manual Loader and the Library home screen:
 * cached sections (if any) render immediately while the active mirror is
 * probed and revalidated in the background — see mirror-api.md §6.2.
 */
export function useAppBootstrap(): BootstrapState {
  const [state, setState] = useState<BootstrapState>({ status: 'checking' });

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const mirrors = getOrderedMirrors();
      if (mirrors.length === 0) {
        if (!cancelled) setState({ status: 'loader' });
        return;
      }

      const cached = await getCachedLibrary();
      const cacheIsEnough = hasEnoughLibraryItems(cached);
      if (cacheIsEnough && cached && !cancelled) {
        setState({ status: 'library', sections: cached.sections, refreshing: true });
      }

      const healthy = await findFirstHealthyMirror();
      if (!healthy) {
        if (!cancelled && !cacheIsEnough) setState({ status: 'loader' });
        return;
      }

      try {
        const { sections } = await withMirrorFallback((baseUrl) => getLibrary(baseUrl));
        await putCachedLibrary(sections);
        if (!cancelled) setState({ status: 'library', sections, refreshing: false });
      } catch {
        if (!cancelled && !cacheIsEnough) setState({ status: 'loader' });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
