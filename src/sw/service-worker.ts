/*
 * Offline support: caches the app shell and serves it cache-first.
 *
 * This file is compiled on its own by build/service-worker-plugin.ts, which
 * also defines the two constants declared below. It cannot import other modules.
 */
declare const VERSION: string;
declare const PRECACHE_URLS: string[];

const worker = self as unknown as ServiceWorkerGlobalScope;

// Cache storage is shared by every app on an origin (all project sites under one
// github.io account, for instance), so names include this worker's scope.
const CACHE_PREFIX = `shell:${worker.registration.scope}:`;
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;

worker.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

worker.addEventListener('message', (event) => {
  // Sent when the user accepts the "update available" prompt.
  if ((event.data as { type?: unknown } | null)?.type === 'SKIP_WAITING') {
    void worker.skipWaiting();
  }
});

worker.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const scope = new URL(worker.registration.scope);

  if (request.method !== 'GET' || url.origin !== scope.origin) return;
  if (!url.pathname.startsWith(scope.pathname)) return;
  // The cache holds whole files only, so a request for part of one goes to the
  // network. Answering it with the whole file breaks video seeking in Safari.
  if (request.headers.has('range')) return;

  const isShellNavigation =
    request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`);

  event.respondWith(cacheFirst(isShellNavigation ? scope.href : request));
});

async function precache(): Promise<void> {
  const cache = await caches.open(CACHE_NAME);
  // `reload` bypasses the HTTP cache so a new version never stores stale files.
  await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
}

async function activate(): Promise<void> {
  const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX));
  // Caches are listed oldest first. Delete only those made before this one: a
  // later one belongs to a newer version that may still be installing.
  const outdated = names.slice(0, Math.max(names.indexOf(CACHE_NAME), 0));
  await Promise.all(outdated.map((name) => caches.delete(name)));
  // Control the page that registered us, so it works offline without a reload.
  await worker.clients.claim();
}

async function cacheFirst(request: Request | string): Promise<Response> {
  // Cache storage can fail (a damaged profile, for instance). The app must still
  // load from the network then.
  const cached = await fromCache(request).catch(() => undefined);
  return cached ?? fetch(request);
}

async function fromCache(request: Request | string): Promise<Response | undefined> {
  const cache = await caches.open(CACHE_NAME);
  // Some hosts send `Vary: Origin`, which would otherwise cause false misses.
  return cache.match(request, { ignoreVary: true });
}
