import { createEmitter } from '../lib/emitter';
import type { KeyValueStore } from '../lib/storage';

/**
 * - `installed`: running as an installed app.
 * - `prompt`: the browser offered an install dialog that we can open.
 * - `ios`: installation is manual, through the Share menu.
 * - `unavailable`: no offer (unsupported browser, or not offered yet).
 */
export type InstallState = 'installed' | 'prompt' | 'ios' | 'unavailable';

const DISMISSED_KEY = 'phone-first:install-dismissed';

/** Not yet part of the TypeScript DOM types; Chromium-based browsers only. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

export function isIos(device: {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}): boolean {
  if (/iPad|iPhone|iPod/.test(device.userAgent)) return true;
  // iPadOS asks for desktop sites by default and then identifies as a Mac.
  return device.platform === 'MacIntel' && device.maxTouchPoints > 1;
}

export interface InstallEnvironment {
  /** Receives `beforeinstallprompt` and `appinstalled`, normally `window`. */
  events: EventTarget;
  isStandalone: boolean;
  isIos: boolean;
  store: KeyValueStore;
}

export type InstallController = ReturnType<typeof createInstallController>;

export function createInstallController({
  events,
  isStandalone,
  isIos,
  store,
}: InstallEnvironment) {
  const changes = createEmitter();
  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let installed = isStandalone;
  let dismissed = store.get(DISMISSED_KEY) === 'true';

  events.addEventListener('beforeinstallprompt', (event) => {
    // Suppress the browser's own banner so that the app can choose when to ask.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    changes.emit();
  });

  events.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    changes.emit();
  });

  function state(): InstallState {
    if (installed) return 'installed';
    if (deferredPrompt) return 'prompt';
    return isIos ? 'ios' : 'unavailable';
  }

  return {
    state,
    /** Whether to volunteer the offer. Settings still shows it after dismissal. */
    shouldAnnounce(): boolean {
      return !dismissed && (state() === 'prompt' || state() === 'ios');
    },
    async install(): Promise<void> {
      const event = deferredPrompt;
      if (!event) return;
      // Each event can open the dialog only once.
      deferredPrompt = null;
      changes.emit();
      await event.prompt();
    },
    dismiss: (): void => {
      dismissed = true;
      store.set(DISMISSED_KEY, 'true');
      changes.emit();
    },
    subscribe: changes.subscribe,
  };
}
