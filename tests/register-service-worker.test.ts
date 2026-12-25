import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from '../src/pwa/register-service-worker';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** One tab. It is `controlled` if a worker was already serving it when it loaded. */
async function openTab({ controlled }: { controlled: boolean }) {
  const reload = vi.fn();
  const waiting = { state: 'installed', postMessage: vi.fn(), addEventListener: () => undefined };
  const container = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    register: () =>
      Promise.resolve(Object.assign(new EventTarget(), { waiting, installing: null })),
  });
  vi.stubGlobal('navigator', { serviceWorker: container });
  vi.stubGlobal('window', { location: { reload } });
  vi.stubGlobal('document', new EventTarget());

  let applyUpdate: (() => void) | undefined;
  await registerServiceWorker((apply) => {
    applyUpdate = apply;
  });

  return {
    reload,
    skipWaiting: waiting.postMessage,
    /** Presses "Reload" in this tab. */
    accept: () => applyUpdate?.(),
    /** A worker takes control of this tab. */
    takeControl(): void {
      container.controller = {};
      container.dispatchEvent(new Event('controllerchange'));
    },
  };
}

describe('a new worker taking control', () => {
  it('reloads a tab where the update was accepted in another tab', async () => {
    const tab = await openTab({ controlled: true });

    tab.takeControl();

    expect(tab.reload).toHaveBeenCalledOnce();
  });

  it('does not reload on the first install', async () => {
    const tab = await openTab({ controlled: false });

    tab.takeControl();

    expect(tab.reload).not.toHaveBeenCalled();
  });

  it('reloads for an update that follows the first install in the same tab', async () => {
    const tab = await openTab({ controlled: false });

    tab.takeControl();
    tab.takeControl();

    expect(tab.reload).toHaveBeenCalledOnce();
  });

  it('reloads only once, however often control changes', async () => {
    const tab = await openTab({ controlled: true });

    tab.takeControl();
    tab.takeControl();

    expect(tab.reload).toHaveBeenCalledOnce();
  });

  it('reloads the tab where the update was accepted', async () => {
    const tab = await openTab({ controlled: true });

    tab.accept();
    expect(tab.skipWaiting).toHaveBeenCalledExactlyOnceWith({ type: 'SKIP_WAITING' });
    expect(tab.reload).not.toHaveBeenCalled();
    tab.takeControl();

    expect(tab.reload).toHaveBeenCalledOnce();
  });
});
