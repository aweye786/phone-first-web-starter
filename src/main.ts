import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/components.css';

import { mountShell } from './app/shell';
import { createSafeStore } from './lib/storage';
import { createInstallController, isIos } from './pwa/install';
import { mountInstallBanner } from './pwa/install-banner';
import { registerServiceWorker } from './pwa/register-service-worker';
import { showUpdatePrompt } from './pwa/update-prompt';
import { screens } from './screens';
import { createThemeController } from './theme/theme';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('index.html must contain an element with id="app"');

const store = createSafeStore(() => window.localStorage);

const theme = createThemeController({
  root: document.documentElement,
  store,
  systemDark: window.matchMedia('(prefers-color-scheme: dark)'),
});

// Created straight away so that an early `beforeinstallprompt` is not missed.
const install = createInstallController({
  events: window,
  isStandalone:
    window.matchMedia('(display-mode: standalone)').matches ||
    // Safari on iOS reports this instead on older versions.
    (navigator as { standalone?: boolean }).standalone === true,
  isIos: isIos(navigator),
  store,
});

const { notices } = mountShell(root, screens, { theme, install });
mountInstallBanner(notices, install);

// Only production builds have a service worker; caching would hinder development.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    registerServiceWorker((applyUpdate) => {
      showUpdatePrompt(notices, applyUpdate);
    }).catch((error: unknown) => {
      console.error('Service worker registration failed', error);
    });
  });
}
