import { describe, expect, it, vi } from 'vitest';
import { createInstallController, isIos } from '../src/pwa/install';
import { memoryStore } from './fakes';

function setup(options: { isStandalone?: boolean; isIos?: boolean } = {}) {
  const events = new EventTarget();
  const store = memoryStore();
  const install = createInstallController({
    events,
    store,
    isStandalone: false,
    isIos: false,
    ...options,
  });

  function offerInstall() {
    const prompt = vi.fn(() => Promise.resolve());
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    events.dispatchEvent(event);
    return { event, prompt };
  }

  return { events, store, install, offerInstall };
}

describe('install controller', () => {
  it('holds back the browser prompt until asked', async () => {
    const { install, offerInstall } = setup();

    const { event, prompt } = offerInstall();

    expect(event.defaultPrevented).toBe(true);
    expect(install.state()).toBe('prompt');
    expect(prompt).not.toHaveBeenCalled();

    await install.install();

    expect(prompt).toHaveBeenCalledOnce();
    expect(install.state()).toBe('unavailable');
  });

  it('stops announcing once dismissed, but can still install', () => {
    const { install, offerInstall } = setup();
    offerInstall();

    install.dismiss();

    expect(install.shouldAnnounce()).toBe(false);
    expect(install.state()).toBe('prompt');
  });

  it('offers nothing when already running as an app', () => {
    const { install } = setup({ isStandalone: true, isIos: true });

    expect(install.state()).toBe('installed');
    expect(install.shouldAnnounce()).toBe(false);
  });
});

describe('isIos', () => {
  const desktop = { userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel' };

  it('recognises an iPad that identifies as a Mac', () => {
    expect(isIos({ ...desktop, maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ ...desktop, maxTouchPoints: 0 })).toBe(false);
  });
});
