import { useCallback, useEffect, useState } from 'react';
import { PSRTImage } from '@psrt/react-image';
import '@psrt/react-image/style.css';
import { resolveAssetUrl as sdkResolveAssetUrl } from '@psrt/sdk';
import type { Route } from '../lib/hashRoute';
import { getChapter, resolveAsset } from '../api/mirrorClient';
import { withMirrorFallback } from '../api/mirrorFallback';
import { getCachedChapter, putCachedChapter } from '../services/chapterCache';
import { getLocalFile } from '../services/localFilesStore';
import { getLocalImageDataUri, localKeyFromRef } from '../services/localImageStore';
import { putProgress } from '../services/progressStore';
import { getCachedTitle } from '../services/titleCache';
import { dataUriToBlobUrl } from '../lib/blobUrl';
import { useDocumentFonts } from '../hooks/useDocumentFonts';
import { useReaderPSRT } from '../reader/useReaderPSRT';
import { useReaderDisplayDocument } from '../reader/useReaderDisplayDocument';
import { NOT_FOUND_IMAGE_SRC } from '../lib/notFoundImage';
import s from './ReaderPage.module.css';

type Props = {
  route: Extract<Route, { name: 'reader-mirror' }> | Extract<Route, { name: 'reader-local' }>;
  showTexts: boolean;
};

export function ReaderPage({ route, showTexts }: Props) {
  const [raw, setRaw] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRaw(null);
    setLoadError(null);

    if (route.name === 'reader-local') {
      void getLocalFile(route.id).then((file) => {
        if (cancelled) return;
        if (!file) {
          setLoadError('Arquivo local não encontrado.');
          return;
        }
        setLabel(file.name);
        setRaw(file.text);
      });
      return () => {
        cancelled = true;
      };
    }

    const { sku, chapter } = route;
    setLabel(`${sku} · ${chapter}`);

    void (async () => {
      const cached = await getCachedChapter(sku, chapter);
      if (cached && !cancelled) setRaw(cached);

      try {
        const fresh = await withMirrorFallback((baseUrl) => getChapter(baseUrl, sku, chapter));
        await putCachedChapter(sku, chapter, fresh);
        if (!cancelled) setRaw(fresh);

        const cachedTitle = await getCachedTitle(sku, 1);
        await putProgress({
          sku,
          chapter,
          title: cachedTitle?.title ?? sku,
          coverUrl: cachedTitle?.cover_url ?? '',
        });
      } catch (e) {
        if (!cancelled && !cached) {
          setLoadError(e instanceof Error ? e.message : 'Não foi possível carregar este capítulo.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [route]);

  const { document, registry, loading, error } = useReaderPSRT(raw);

  const resolveMirrorFallback = useCallback(
    async (pageName: string, expandedUrl: string) => {
      if (route.name !== 'reader-mirror' || !document) return undefined;
      const index = document.pages.findIndex((p) => p.name === pageName);
      if (index < 0) return undefined;
      const pg = String(index + 1).padStart(2, '0');
      try {
        const { url } = await withMirrorFallback((baseUrl) =>
          resolveAsset(baseUrl, route.sku, route.chapter, pg),
        );
        return url || expandedUrl;
      } catch {
        return undefined;
      }
    },
    [route, document],
  );

  const displayDocument = useReaderDisplayDocument(document, registry, resolveMirrorFallback);

  const resolveFontAssetUrl = useCallback(
    async (url: string) => {
      const trimmed = url.trim();
      const localKey = localKeyFromRef(trimmed);
      if (localKey) {
        const dataUri = await getLocalImageDataUri(localKey);
        return dataUri ? dataUriToBlobUrl(dataUri) : '';
      }
      return sdkResolveAssetUrl(url, { registry, consts: document?.consts ?? {} });
    },
    [document?.consts, registry],
  );
  useDocumentFonts(document?.fonts, resolveFontAssetUrl);

  return (
    <div className={s.scroll}>
      {label ? <div className={s.fileLabel}>{label}</div> : null}

      {loadError ? <p className={s.status}>{loadError}</p> : null}
      {loading ? <p className={s.status}>Carregando documento…</p> : null}
      {error ? <p className={s.status}>{error.message}</p> : null}

      {displayDocument?.pages.map((page) => (
        <section key={page.name} className={s.pageSection}>
          <PSRTImage
            psrt={displayDocument}
            pageName={page.name}
            showTexts={showTexts}
            fallbackImage={NOT_FOUND_IMAGE_SRC}
          />
        </section>
      ))}
    </div>
  );
}
