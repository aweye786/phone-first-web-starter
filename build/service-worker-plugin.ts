import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { transformWithOxc, type Plugin, type ResolvedConfig } from 'vite';

const OUTPUT_FILE = 'sw.js';

/**
 * Files that tell a host how to serve the site, when they sit at the publish
 * root. Hosts read them and often answer 404 to a request for one, which would
 * stop the worker installing. Dotfiles such as `.nojekyll` are skipped already.
 */
const HOST_FILES = new Set([
  '_headers',
  '_redirects',
  '_routes.json',
  '_worker.js',
  'CNAME',
  'staticwebapp.config.json',
  'web.config',
]);

/**
 * Audio and video. Players ask for these a range at a time, which the worker
 * cannot answer from a whole cached file (Safari then fails to seek), and they
 * are too large to download up front.
 */
const MEDIA = /\.(3gp|aac|flac|m4a|m4s|m4v|mkv|mov|mp3|mp4|oga|ogg|ogv|opus|wav|weba|webm)$/i;

/**
 * Writes `sw.js` after a production build.
 *
 * The service worker needs to know the hashed file names Vite produced, so this
 * plugin lists the build output, derives a version from the file contents and
 * prepends both to the compiled worker source. Any change to the app therefore
 * changes `sw.js`, which is how browsers detect that an update is available.
 */
export function serviceWorker(source: string): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'service-worker',
    apply: 'build',

    configResolved(resolved) {
      config = resolved;
    },

    // Runs only after a successful build, once every output file is on disk.
    async writeBundle() {
      const outDir = resolve(config.root, config.build.outDir);
      const files = await listFiles(outDir);

      const sourcePath = resolve(config.root, source);
      const workerSource = await readFile(sourcePath, 'utf8');
      const { code } = await transformWithOxc(workerSource, sourcePath);

      const hash = createHash('sha256').update(code);
      for (const file of files) {
        hash.update(file).update(await readFile(join(outDir, file)));
      }
      const version = hash.digest('hex').slice(0, 12);

      // index.html is cached as "./", the URL people actually visit. Host files
      // still count towards the version above: changing response headers, say,
      // must make the worker fetch everything again.
      const cached = files.filter(
        (file) => file !== 'index.html' && !HOST_FILES.has(file) && !MEDIA.test(file),
      );
      const urls = ['./', ...cached.map(toUrl)];
      const header = [
        `const VERSION = ${JSON.stringify(version)};`,
        `const PRECACHE_URLS = ${JSON.stringify(urls)};`,
      ].join('\n');

      await writeFile(join(outDir, OUTPUT_FILE), `${header}\n${code}`);
    },
  };
}

/**
 * Escapes the characters that would change the meaning of a file name in a URL.
 * The browser escapes the rest itself, just as it does when the page asks.
 */
function toUrl(file: string): string {
  return file.replace(/[%?#]/g, encodeURIComponent);
}

/** Every file in the build output, as sorted relative paths with `/` separators. */
async function listFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((file) => file !== OUTPUT_FILE && !file.endsWith('.map') && !/(^|\/)\./.test(file))
    .sort();
}
