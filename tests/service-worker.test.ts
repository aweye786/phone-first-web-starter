import { afterEach, describe, expect, it, vi } from 'vitest';

const SCOPE = 'https://example.com/app/';
const PREFIX = `shell:${SCOPE}:`;

type Listener = (event: unknown) => void;

/**
 * Loads the worker with stand-ins for the globals it uses. `existing` lists the
 * caches already on the origin, oldest first, which is how `caches.keys()`
 * reports them. The worker being loaded is version "v2".
 */
async function loadWorker(existing: string[], { storageFails = false } = {}) {
  const listeners = new Map<string, Listener>();
  const names = new Set(existing);

  vi.stubGlobal('VERSION', 'v2');
  vi.stubGlobal('PRECACHE_URLS', ['./']);
  vi.stubGlobal('self', {
    registration: { scope: SCOPE },
    clients: { claim: () => Promise.resolve() },
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
  });
  vi.stubGlobal('caches', {
    keys: () => Promise.resolve([...names]),
    delete: (name: string) => Promise.resolve(names.delete(name)),
    open: () =>
      storageFails
        ? Promise.reject(new Error('UnknownError'))
        : Promise.resolve({ match: () => Promise.resolve(undefined) }),
  });

  // The worker is compiled for a different environment from the tests, so the
  // path is held in a variable to keep it out of this TypeScript project.
  const workerPath = '../src/sw/service-worker.ts';
  vi.resetModules();
  await import(workerPath);

  return {
    cacheNames: () => [...names],
    async request(url: string, init?: RequestInit): Promise<Response | undefined> {
      let answer: Promise<Response> | undefined;
      listeners.get('fetch')?.({
        request: new Request(url, init),
        respondWith: (response: Promise<Response>) => {
          answer = response;
        },
      });
      return answer;
    },
    async activate(): Promise<void> {
      let done: Promise<unknown> = Promise.resolve();
      listeners.get('activate')?.({
        waitUntil: (promise: Promise<unknown>) => {
          done = promise;
        },
      });
      await done;
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('service worker activation', () => {
  it('removes the caches of earlier versions only', async () => {
    const otherApp = 'shell:https://example.com/other/:v1';
    const worker = await loadWorker([`${PREFIX}v1`, otherApp, `${PREFIX}v2`]);

    await worker.activate();

    expect(worker.cacheNames()).toEqual([otherApp, `${PREFIX}v2`]);
  });

  it('keeps the cache that a newer version is still filling', async () => {
    const worker = await loadWorker([`${PREFIX}v1`, `${PREFIX}v2`, `${PREFIX}v3`]);

    await worker.activate();

    expect(worker.cacheNames()).toEqual([`${PREFIX}v2`, `${PREFIX}v3`]);
  });

  it('removes nothing if its own cache has gone', async () => {
    const worker = await loadWorker([`${PREFIX}v1`, `${PREFIX}v3`]);

    await worker.activate();

    expect(worker.cacheNames()).toEqual([`${PREFIX}v1`, `${PREFIX}v3`]);
  });
});

describe('service worker fetch', () => {
  it('uses the network when cache storage fails', async () => {
    const fromNetwork = new Response('from the network');
    vi.stubGlobal('fetch', () => Promise.resolve(fromNetwork));
    const worker = await loadWorker([], { storageFails: true });

    await expect(worker.request(`${SCOPE}assets/app.js`)).resolves.toBe(fromNetwork);
  });

  it('leaves range requests to the network', async () => {
    const worker = await loadWorker([`${PREFIX}v2`]);

    // Not answering hands the request back to the browser.
    const answer = worker.request(`${SCOPE}clip.mp4`, { headers: { range: 'bytes=0-1' } });

    await expect(answer).resolves.toBeUndefined();
  });
});
