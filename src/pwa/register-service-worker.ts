/**
 * Registers the service worker and reports when a new version is waiting.
 *
 * `onUpdateReady` receives a function that activates the new version and reloads
 * the page. Nothing changes until it is called, so the user never loses their
 * place unexpectedly.
 */
export async function registerServiceWorker(
  onUpdateReady: (applyUpdate: () => void) => void,
): Promise<void> {
  const container = navigator.serviceWorker;
  const registration = await container.register(`${import.meta.env.BASE_URL}sw.js`);
  let reloadRequested = false;

  // Also fires when the very first worker takes control; do not reload then.
  container.addEventListener('controllerchange', () => {
    if (reloadRequested) window.location.reload();
  });

  function applyUpdate(): void {
    reloadRequested = true;
    const { waiting } = registration;
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    // Another tab has already activated the update.
    else window.location.reload();
  }

  function watch(worker: ServiceWorker): void {
    const report = (): void => {
      // With no controller this is the first install, not an update.
      if (worker.state === 'installed' && container.controller) onUpdateReady(applyUpdate);
    };
    worker.addEventListener('statechange', report);
    report();
  }

  // An update may already be waiting or installing from an earlier visit.
  const pending = registration.waiting ?? registration.installing;
  if (pending) watch(pending);

  registration.addEventListener('updatefound', () => {
    if (registration.installing) watch(registration.installing);
  });

  // Installed apps can stay open for days, so look again on returning to them.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // Fails when offline, which is expected.
      registration.update().catch(() => undefined);
    }
  });
}
