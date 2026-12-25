import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { serviceWorker } from '../build/service-worker-plugin.ts';

const WORKER = fileURLToPath(new URL('../src/sw/service-worker.ts', import.meta.url));

const directories: string[] = [];

afterEach(async () => {
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

/** Runs the plugin over a build output holding `files`; returns what it precaches. */
async function precacheUrls(files: string[]): Promise<string[]> {
  const root = await mkdtemp(join(tmpdir(), 'sw-plugin-'));
  directories.push(root);
  for (const file of files) {
    await mkdir(dirname(join(root, 'dist', file)), { recursive: true });
    await writeFile(join(root, 'dist', file), file);
  }

  const plugin = serviceWorker(WORKER);
  const hooks = plugin as unknown as {
    configResolved(config: { root: string; build: { outDir: string } }): void;
    writeBundle(): Promise<void>;
  };
  hooks.configResolved({ root, build: { outDir: 'dist' } });
  await hooks.writeBundle();

  const output = await readFile(join(root, 'dist', 'sw.js'), 'utf8');
  const list = /^const PRECACHE_URLS = (.*);$/m.exec(output)?.[1] ?? '[]';
  return JSON.parse(list) as string[];
}

describe('service worker plugin', () => {
  it('writes URLs that lead to the right files, whatever their names', async () => {
    const files = ['C#.png', '50%.png', 'what?.txt', 'two words.png', 'icons/icon@2x.png'];

    const urls = await precacheUrls(files);

    // What a static server would look up for each URL.
    const served = urls.map((url) =>
      decodeURIComponent(new URL(url, 'https://example.com/').pathname.slice(1)),
    );
    expect(served.sort()).toEqual([...files, ''].sort());
    // Left as the browser writes it, so that the cached entry is found.
    expect(urls).toContain('icons/icon@2x.png');
  });

  it('leaves out files that configure the host, which may not be served', async () => {
    // Asking for one can return 404, and one failure stops the worker installing.
    const hostFiles = [
      '.htaccess',
      '.nojekyll',
      '_headers',
      '_redirects',
      '_routes.json',
      '_worker.js',
      'CNAME',
      'staticwebapp.config.json',
      'web.config',
    ];
    // Only the publish root is special; robots.txt is an ordinary public file.
    const ordinary = ['docs/CNAME', 'docs/_headers', 'robots.txt'];

    const urls = await precacheUrls([...hostFiles, ...ordinary]);

    expect(urls).toEqual(['./', ...ordinary]);
  });

  it('leaves out audio and video, which need range requests', async () => {
    const media = ['clip.mp4', 'intro.MOV', 'loop.webm', 'sounds/tap.mp3', 'assets/talk-a1b2.m4a'];

    const urls = await precacheUrls([...media, 'poster.jpg']);

    expect(urls).toEqual(['./', 'poster.jpg']);
  });
});
