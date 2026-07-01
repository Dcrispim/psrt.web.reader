import { useEffect, useState } from 'react';
import { resolveAssetUrl as sdkResolveAssetUrl } from '@psrt/sdk';
import type { AssetRegistry, PsrtDocument } from '@psrt/sdk';
import { dataUriToBlobUrl } from '../lib/blobUrl';
import { getLocalImageDataUri, localKeyFromRef } from '../services/localImageStore';

function toDisplayUrl(value: string): string {
  if (value.startsWith('data:')) return dataUriToBlobUrl(value);
  return value;
}

function isDisplayableImageUrl(value: string): boolean {
  return (
    value.startsWith('data:') ||
    value.startsWith('blob:') ||
    /^https?:\/\//i.test(value)
  );
}

async function resolveReaderAssetUrl(
  url: string,
  registry: AssetRegistry,
  consts: Record<string, string>,
  resolveMirrorFallback?: (expandedUrl: string) => Promise<string | undefined>,
): Promise<string> {
  const trimmed = url.trim();
  const localKey = localKeyFromRef(trimmed);
  if (localKey) {
    const dataUri = await getLocalImageDataUri(localKey);
    if (dataUri && isDisplayableImageUrl(dataUri)) {
      return toDisplayUrl(dataUri);
    }
    return trimmed;
  }

  const uri = await sdkResolveAssetUrl(url, {
    registry,
    consts,
    fetch: async (expanded) => {
      if (isDisplayableImageUrl(expanded)) return undefined;
      return resolveMirrorFallback?.(expanded);
    },
  });
  if (uri && isDisplayableImageUrl(uri)) return toDisplayUrl(uri);
  return uri;
}

/**
 * Resolves page image URLs for display: `@local:` refs come from IndexedDB,
 * everything already-absolute passes through, and anything else falls back
 * to `resolveMirrorFallback` (the mirror's per-page asset resolution endpoint).
 */
export function useReaderDisplayDocument(
  document: PsrtDocument | null,
  registry: AssetRegistry,
  resolveMirrorFallback?: (pageName: string, expandedUrl: string) => Promise<string | undefined>,
): PsrtDocument | null {
  const [displayDocument, setDisplayDocument] = useState<PsrtDocument | null>(null);

  useEffect(() => {
    if (!document) {
      setDisplayDocument(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      const consts = document.consts ?? {};
      const resolvedByPage: Record<string, string> = {};

      await Promise.all(
        document.pages.map(async (page) => {
          const rawUrl = page.imageUrl?.trim() ?? '';
          if (!rawUrl) return;
          const resolved = await resolveReaderAssetUrl(
            rawUrl,
            registry,
            consts,
            resolveMirrorFallback
              ? (expanded) => resolveMirrorFallback(page.name, expanded)
              : undefined,
          );
          if (resolved) resolvedByPage[page.name] = resolved;
        }),
      );

      if (!cancelled) {
        setDisplayDocument({
          ...document,
          pages: document.pages.map((page) => ({
            ...page,
            imageUrl: resolvedByPage[page.name] ?? page.imageUrl,
          })),
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [document, registry, resolveMirrorFallback]);

  return displayDocument;
}
