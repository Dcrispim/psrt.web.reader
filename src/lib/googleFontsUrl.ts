const GOOGLE_FONTS_HOSTS = new Set(['fonts.googleapis.com', 'fonts.google.com']);

export function isGoogleFontsCssUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, '');
    if (!GOOGLE_FONTS_HOSTS.has(host)) return false;
    return u.pathname.includes('/css');
  } catch {
    return false;
  }
}

/**
 * Normalizes Google Fonts download/list URLs and css2 API links to a canonical css2 URL.
 */
export function normalizeDocumentFontUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return trimmed;

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '');

    if (GOOGLE_FONTS_HOSTS.has(host) && u.pathname.includes('/css')) {
      return u.href;
    }

    if (host === 'fonts.google.com' && u.pathname.includes('/download/list')) {
      const family = u.searchParams.get('family');
      if (family) {
        const encoded = family.trim().replace(/\s+/g, '+');
        return `https://fonts.googleapis.com/css2?family=${encoded}&display=swap`;
      }
    }
  } catch {
    /* keep raw */
  }

  return trimmed;
}

/** Last path segment of a font ref (URL, `@const@path`, or filesystem path). */
export function fontBasenameFromRef(ref: string): string {
  const trimmed = ref.trim();
  const noQuery = trimmed.split('?')[0] ?? trimmed;
  return noQuery.replace(/\\/g, '/').split('/').pop() ?? noQuery;
}

/** Derives CSS `font-family` names from a filename such as `Cause.woff2`. */
export function familyNamesFromFontBasename(base: string): string[] {
  const withoutExt = base.replace(/\.(woff2?|ttf|otf)$/i, '');
  if (!withoutExt) return [];
  const match = withoutExt.match(/([a-z]+)-latin/i);
  if (match) {
    return [match[1].charAt(0).toUpperCase() + match[1].slice(1)];
  }
  return [withoutExt.slice(0, 48)];
}
