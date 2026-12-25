import { defineConfig } from 'vitest/config';
import { serviceWorker } from './build/service-worker-plugin.ts';

/**
 * The URL path the app is served from. The default suits a GitHub Pages project
 * site; set BASE_PATH to override it, for example `BASE_PATH=/ npm run build`.
 */
function basePath(): string {
  const value = process.env.BASE_PATH ?? '/phone-first-web-starter/';
  return value.endsWith('/') ? value : `${value}/`;
}

export default defineConfig({
  base: basePath(),
  plugins: [serviceWorker('src/sw/service-worker.ts')],
  test: {
    // Tests read these stylesheets, which Vitest would otherwise blank out.
    css: { include: [/base\.css/, /tokens\.css/] },
  },
});
