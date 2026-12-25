/**
 * A tiny hash-based router. Routes live after the `#`, so the app works on any
 * static host without rewrite rules.
 */
export interface Route {
  /** Starts with a slash, for example `/search`. */
  path: string;
}

/** The parts of `window` the router uses, so that tests can supply a fake. */
export interface RouterWindow {
  location: { hash: string };
  history: { replaceState(data: unknown, unused: string, url: string): void };
  addEventListener(type: 'hashchange', listener: () => void): void;
  removeEventListener(type: 'hashchange', listener: () => void): void;
}

export interface RouterOptions<T extends Route> {
  /** The first route is the home screen and the fallback for unknown paths. */
  routes: readonly [T, ...T[]];
  onChange: (route: T, details: { isInitial: boolean }) => void;
  target?: RouterWindow;
}

export function hrefFor(path: string): string {
  return `#${path}`;
}

/**
 * Turns a location hash into a route path. Returns `null` for hashes that are
 * ordinary in-page anchors (such as `#help`), which the router leaves alone.
 */
export function pathFromHash(hash: string): string | null {
  if (hash === '' || hash === '#') return '/';
  if (!hash.startsWith('#/')) return null;

  const path = hash.slice(1).split('?', 1)[0] ?? '/';
  return decode(path).replace(/\/+$/, '') || '/';
}

/** Browsers report `#/café` as `#/caf%C3%A9`, which would not match the route. */
function decode(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    // A stray `%` typed into the address: treat the path as written.
    return path;
  }
}

/** Starts listening for navigation. Returns a function that stops the router. */
export function startRouter<T extends Route>(options: RouterOptions<T>): () => void {
  const { routes, onChange, target = window } = options;
  const [home] = routes;
  let current: T | undefined;

  function resolve(): void {
    const path = pathFromHash(target.location.hash);
    if (path === null && current) return;

    const match = path === null ? home : routes.find((route) => route.path === path);
    // Correct the address for unknown paths without adding a history entry.
    if (!match) target.history.replaceState(null, '', hrefFor(home.path));

    const next = match ?? home;
    if (next === current) return;

    const isInitial = current === undefined;
    current = next;
    onChange(next, { isInitial });
  }

  target.addEventListener('hashchange', resolve);
  resolve();

  return () => {
    target.removeEventListener('hashchange', resolve);
  };
}
