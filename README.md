# Phone-first web starter

[![CI](https://github.com/aweye786/phone-first-web-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/aweye786/phone-first-web-starter/actions/workflows/ci.yml)

A template for web apps that are used mainly on phones. The layout, bottom-tab
navigation, offline support and install offer are already in place, so you can
start on your own features.

**Live demo:** https://aweye786.github.io/phone-first-web-starter/ (open it on a phone)

It is written in TypeScript with plain CSS, built with Vite and tested with
Vitest. There is no UI framework and there are no runtime dependencies.

<p>
  <img src="docs/home-light.png" alt="The Home screen in the light theme, with four cards and a bottom tab bar" width="280">
  <img src="docs/settings-dark.png" alt="The Settings screen in the dark theme, with the appearance choices" width="280">
</p>

## What you get

- A sticky header and a bottom tab bar with four example screens: Home, Search,
  Profile and Settings.
- A small hash-based router, so any static host works without rewrite rules.
- Safe-area insets for notches and home indicators, and `100dvh` for mobile
  toolbars.
- Touch targets of at least 44 by 44 CSS pixels.
- Light and dark themes that follow the device, with a saved manual choice.
- A web app manifest, placeholder icons, and a service worker with a versioned
  cache and an "update available" prompt.
- An install button where the browser offers one, and an "Add to Home Screen"
  hint on iOS.
- Landmarks, `aria-current` on the active tab, visible focus styles, a skip link
  and respect for reduced motion.
- Focus is not lost when a button removes itself (**Not now**, **Later**,
  **Install**): if focus was there, it moves to the main content. Focus that was
  anywhere else is left alone.
- Focused controls are not hidden behind a notice: scrolling allows for the
  measured height of everything fixed at the bottom.

## Layout

```
+---------------------------------+
| (safe area)                     |
| Screen title            [theme] |  header, sticks to the top
+---------------------------------+
|                                 |
|                                 |
|         Screen content          |  <main>, scrolls with the page
|                                 |
|   +-------------------------+   |
|   | Install / update notice |   |  shown only when needed
|   +-------------------------+   |
+---------------------------------+
|  Home  Search  Profile Settings |  tab bar, sticks to the bottom
| (safe area)                     |
+---------------------------------+
```

## Quick start

You need Node.js 22.13 or later in the 22 series, 24, or 26 and later.

On GitHub, choose **Use this template** to make your own repository, or clone
this one:

```sh
git clone https://github.com/aweye786/phone-first-web-starter.git
cd phone-first-web-starter
npm install
npm run dev
```

The development server prints the address to open. It includes the base path,
for example `http://localhost:5173/phone-first-web-starter/`.

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Development server (no service worker)         |
| `npm run build`   | Type check, then build into `dist/`            |
| `npm run preview` | Serve the built app, including offline support |
| `npm test`        | Run the unit tests once                        |
| `npm run lint`    | Run ESLint                                     |
| `npm run format`  | Format with Prettier                           |
| `npm run icons`   | Regenerate the placeholder icons               |

To try it on a phone on the same network, run `npm run dev -- --host`. Phones
treat that address as insecure, so offline support and installation need an
HTTPS deployment.

## Project structure

```
index.html                 Page, meta tags and early theme script
vite.config.ts             Base path and build setup
build/
  service-worker-plugin.ts Writes sw.js after each build
public/
  manifest.webmanifest     App name, colours and icons
  icons/                   PNG icons
scripts/
  generate-icons.mjs       Draws the placeholder icons
src/
  main.ts                  Connects the parts
  app/shell.ts             Header, main area and tab bar
  router/router.ts         Hash router
  theme/theme.ts           Theme preference
  pwa/                     Install offer, service worker registration, prompts
  sw/service-worker.ts     Offline caching
  screens/                 One file per screen
  ui/                      DOM helper, icons, notice component
  lib/                     Safe storage and a tiny event emitter
  styles/                  Tokens, base, shell and component CSS
tests/                     Unit tests
```

## Add a screen

1. Create `src/screens/saved.ts`:

   ```ts
   import { h } from '../ui/dom';
   import type { Screen } from './screen';

   export const saved: Screen = {
     path: '/saved',
     title: 'Saved',
     icon: 'home', // or add your own to src/ui/icons.ts
     render(container) {
       container.append(h('p', {}, 'Nothing saved yet.'));
       return undefined; // or a clean-up function
     },
   };
   ```

2. Add it to the array in `src/screens/index.ts`.

The tab, route, header title and document title follow from that. Three to five
tabs fit comfortably on a phone.

`h()` adds strings as text, not HTML, so it is safe to use with user input.

## Make it your own

- **Name:** `index.html`, `public/manifest.webmanifest`, `package.json` and the
  `document.title` line in `src/app/shell.ts`.
- **Colours and sizes:** `src/styles/tokens.css`. The dark values appear twice
  and must match. If you change `--surface` or `--background`, update the colours
  in the manifest and the `theme-color` tag too.
- **Icons:** replace the files in `public/icons/`, or edit
  `scripts/generate-icons.mjs` and run `npm run icons`. Keep important artwork in
  the central 80% of the maskable icon.
- **Sample content:** the Search and Profile screens use made-up data. Search
  filters as you type; pressing Enter only dismisses the keyboard and moves to
  the result count. Replace that submit handler if your search needs one.

## How offline support works

The service worker is only used in production builds.

1. After building, a small Vite plugin lists the files in `dist/`, derives a
   version from their contents and writes `sw.js`.
2. On the first visit the worker stores those files in a cache named after that
   version and its scope.
3. Those files are then served from the cache first. Other requests, including
   any API calls you add, go to the network and are not cached.
4. After you deploy a change, the browser finds a new `sw.js`, which downloads
   the new files and waits. The app shows **An update is available**.
5. Choosing **Reload** activates the new version and removes the old cache.
   Every open tab and window of the app then reloads, so that none is left
   running code whose files have gone. Choosing **Later** keeps the current
   version; the new one takes over once all of them have been closed.

A reload in one tab therefore reloads the others without asking. The screen stays
the same, because it is in the address, but anything held only in memory is lost.
If your app has forms or drafts, save them as the user types. The first visit
never reloads.

Everything in `public/` is cached up front, so keep large files out of it. The
exceptions are dotfiles, source maps and files that configure the host, when they
are at the top level: `_headers`, `_redirects`, `_routes.json`, `_worker.js`,
`CNAME`, `staticwebapp.config.json` and `web.config`. A host may answer 404 for
these, and one failed download stops the worker installing. If your host has
another such file, add it to `HOST_FILES` in `build/service-worker-plugin.ts`.

Audio and video files are not cached either, and requests for part of a file (a
`Range` header) always go to the network. Players fetch media in pieces, which a
cache of whole files cannot serve, so media plays only when online. To play it
offline you would need to answer range requests from the cache.

## How installation works

- **Chromium-based browsers** fire `beforeinstallprompt` when they consider the
  app installable. The starter holds that event and shows its own **Install**
  button. The browser decides if and when the event fires.
- **iOS and iPadOS** have no such event, so the app explains how to use
  **Add to Home Screen** from the Share menu.
- **Elsewhere** there is no offer, and Settings says so.

Choosing **Not now** is remembered. The install option stays in Settings.

## Deploy to GitHub Pages

1. In your repository, open **Settings**, then **Pages**, and set **Source** to
   **GitHub Actions**.
2. Push to `main`, or run the **Deploy to GitHub Pages** workflow by hand.

The workflow lints, checks formatting, tests and builds before it publishes, so
a commit that fails any of these is not deployed. It reads the correct base path
from GitHub, so it keeps working if you rename the repository or use a custom
domain.

For local builds and other hosts, the base path defaults to
`/phone-first-web-starter/`. Override it with `BASE_PATH`:

```sh
BASE_PATH=/ npm run build
```

You can also change the default in `vite.config.ts`.

All project sites under one `github.io` account share an origin, and therefore
share `localStorage`. If you publish several apps built from this template,
change the `phone-first:` storage keys so that they do not share settings.

## Browser support

The build targets Vite's default browser baseline (Chrome and Edge 111, Firefox
114, Safari 16.4).

The behaviour has been checked in headless Chrome on Linux with a phone-sized
viewport: navigation, themes, offline reload, the update prompt and installability.
The install button was tested with a simulated browser event.

It has also been checked in Playwright's Linux builds of Firefox 162 and WebKit
27.2, at phone and desktop sizes: navigation, themes, search, blocked storage,
offline reload and the update prompt. These were one-off checks; CI does not run
them.

WebKit on Linux is not Safari, and nothing has been tested on a physical phone.
Check installation, safe-area spacing and offline use on the devices you care
about before relying on them.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)
