import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallController } from '../src/pwa/install';
import { mountInstallBanner } from '../src/pwa/install-banner';
import { showUpdatePrompt } from '../src/pwa/update-prompt';
import { settings } from '../src/screens/settings';
import type { ThemeController } from '../src/theme/theme';
import { FakePage, memoryStore } from './fakes';

let page: FakePage;

beforeEach(() => {
  page = new FakePage();
  vi.stubGlobal('document', page);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A page whose browser has offered installation, with a place for notices. */
function setup() {
  const events = new EventTarget();
  const install = createInstallController({
    events,
    store: memoryStore(),
    isStandalone: false,
    isIos: false,
  });
  const notices = page.createElement('div');
  page.body.append(notices);
  events.dispatchEvent(
    Object.assign(new Event('beforeinstallprompt'), { prompt: () => Promise.resolve() }),
  );
  return { install, notices, container: notices as unknown as HTMLElement };
}

/** Activates a button the way a keyboard does: it has focus when clicked. */
function press(label: string): void {
  const button = page.button(label);
  button.focus();
  button.click();
}

describe('focus after a control removes itself', () => {
  it.each(['Not now', 'Install'])('moves to the main content after "%s"', (label) => {
    const { install, notices, container } = setup();
    mountInstallBanner(container, install);

    press(label);

    expect(notices.children).toEqual([]);
    expect(page.activeElement).toBe(page.main);
  });

  it('moves to the main content after "Later"', () => {
    const { notices, container } = setup();
    showUpdatePrompt(container, () => undefined);

    press('Later');

    expect(notices.children).toEqual([]);
    expect(page.activeElement).toBe(page.main);
  });

  it('moves to the main content after "Install app" in Settings', () => {
    const { install } = setup();
    const theme = { preference: () => 'system', subscribe: () => () => undefined };
    settings.render(page.main as unknown as HTMLElement, {
      theme: theme as unknown as ThemeController,
      install,
    });

    press('Install app');

    expect(page.activeElement).toBe(page.main);
  });

  it('stays put when it was somewhere else', () => {
    const { install, container } = setup();
    mountInstallBanner(container, install);
    const elsewhere = page.createElement('input');
    page.body.append(elsewhere);
    elsewhere.focus();

    install.dismiss();

    expect(page.activeElement).toBe(elsewhere);
  });
});
