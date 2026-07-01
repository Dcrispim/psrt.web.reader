export type Route =
  | { name: 'home' }
  | { name: 'loader' }
  | { name: 'title'; sku: string }
  | { name: 'reader-mirror'; sku: string; chapter: string }
  | { name: 'reader-local'; id: string };

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function parseHash(hash: string = window.location.hash): Route {
  const segments = hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeSegment);

  if (segments.length === 0) return { name: 'home' };

  const [head, ...rest] = segments;
  if (head === 'loader') return { name: 'loader' };
  if (head === 'title' && rest[0]) return { name: 'title', sku: rest[0] };
  if (head === 'reader' && rest[0] === 'local' && rest[1]) {
    return { name: 'reader-local', id: rest[1] };
  }
  if (head === 'reader' && rest[0] && rest[1]) {
    return { name: 'reader-mirror', sku: rest[0], chapter: rest[1] };
  }
  return { name: 'home' };
}

function toHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'loader':
      return '#/loader';
    case 'title':
      return `#/title/${encodeURIComponent(route.sku)}`;
    case 'reader-mirror':
      return `#/reader/${encodeURIComponent(route.sku)}/${encodeURIComponent(route.chapter)}`;
    case 'reader-local':
      return `#/reader/local/${encodeURIComponent(route.id)}`;
  }
}

export function navigateTo(route: Route): void {
  const hash = toHash(route);
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  }
}

export function subscribeHashRoute(onChange: (route: Route) => void): () => void {
  const handler = () => onChange(parseHash());
  window.addEventListener('hashchange', handler);
  return () => window.removeEventListener('hashchange', handler);
}
