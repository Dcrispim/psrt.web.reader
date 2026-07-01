import { useEffect } from 'react';
import { syncDocumentFontsToHead } from '../lib/documentFonts';

/** Loads $FONTS into the page for the reader's live rendering. */
export function useDocumentFonts(
  fontUrls: string[] | undefined,
  resolveAssetUrl?: (url: string) => Promise<string>,
): void {
  const key = (fontUrls ?? []).join('\0');

  useEffect(() => {
    if (!fontUrls?.length) return;
    return syncDocumentFontsToHead(fontUrls, resolveAssetUrl);
  }, [key, fontUrls, resolveAssetUrl]);
}
