import { fontBasenameFromRef, familyNamesFromFontBasename, isGoogleFontsCssUrl, normalizeDocumentFontUrl } from './googleFontsUrl';

const FONT_EXT = /\.(woff2?|ttf|otf)(\?|$)/i;

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export function isFontBinaryDataUri(value: string): boolean {
  return /^data:font\//i.test(value) || /^data:application\/(font-woff2|x-font-ttf|vnd\.ms-fontobject)/i.test(value);
}

export function isFontBinaryUrl(value: string): boolean {
  if (isFontBinaryDataUri(value)) return true;
  try {
    return FONT_EXT.test(new URL(value).pathname);
  } catch {
    return FONT_EXT.test(value);
  }
}

function fontMimeFromUrl(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('.woff2')) return 'font/woff2';
  if (lower.includes('.woff')) return 'font/woff';
  if (lower.includes('.otf')) return 'font/otf';
  return 'font/ttf';
}

function bufferToDataUri(bytes: ArrayBuffer, mime: string): string {
  const u8 = new Uint8Array(bytes);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < u8.length; i += chunkSize) {
    binary += String.fromCharCode(...u8.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function fetchBinaryAsDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const mime = res.headers.get('content-type')?.split(';')[0]?.trim();
    return bufferToDataUri(buf, mime && mime !== 'application/octet-stream' ? mime : fontMimeFromUrl(url));
  } catch {
    return null;
  }
}

export function fontFamilyNamesForUrl(url: string): string[] {
  const normalized = normalizeDocumentFontUrl(url);
  try {
    const file = new URL(normalized).pathname.split('/').pop() ?? normalized;
    const fromUrl = familyNamesFromFontBasename(file);
    if (fromUrl.length > 0) return fromUrl;
  } catch {
    /* not a URL — fall through to path / const ref */
  }

  const fromPath = familyNamesFromFontBasename(fontBasenameFromRef(normalized));
  if (fromPath.length > 0) return fromPath;

  return [];
}

function cssStringEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/** Injects document $FONTS into `document.head` for live preview. */
export function syncDocumentFontsToHead(
  fontUrls: string[],
  resolveAssetUrl?: (url: string) => Promise<string>,
): () => void {
  const head = globalThis.document.head;
  const mounted: HTMLElement[] = [];

  for (const raw of fontUrls) {
    const url = normalizeDocumentFontUrl(raw);
    if (isGoogleFontsCssUrl(url)) {
      const link = globalThis.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      head.appendChild(link);
      mounted.push(link);
      continue;
    }

    const families = fontFamilyNamesForUrl(url);
    if (families.length === 0) continue;

    void (async () => {
      let src = url;
      if (!isFontBinaryDataUri(url) && !isHttpUrl(url)) {
        src = (await resolveAssetUrl?.(url)) ?? '';
      } else if (isHttpUrl(url) && isFontBinaryUrl(url)) {
        src = (await fetchBinaryAsDataUri(url)) ?? url;
      }
      if (!src) return;

      const style = globalThis.document.createElement('style');
      style.dataset.psrtFont = url;
      style.textContent = families
        .map(
          (family) =>
            `@font-face{font-family:'${cssStringEscape(family)}';src:url('${cssStringEscape(src)}');font-display:swap;}`,
        )
        .join('\n');
      head.appendChild(style);
      mounted.push(style);
    })();
  }

  return () => {
    for (const el of mounted) {
      el.remove();
    }
  };
}
