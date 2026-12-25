/**
 * Registers the service worker and reports when a new version is waiting.
 *
 * `onUpdateReady` receives a function that activates the new version. Nothing
 * changes until it is called. Activating removes the old cache, so every open
 * tab then reloads, not only the one where the update was accepted.
 */
export async function registerServiceWorker(
  onUpdateReady: (applyUpdate: () => void) => void,
): Promise<void> {
  const container = navigator.serviceWorker;
  let controlled = Boolean(container.controller);
  let reloading = false;

  // Listens before registering, so that no change of worker can be missed.
  container.addEventListener('controllerchange', () => {
    // The first worker to take control is not an update, so there is no reload.
    // The flag stops a second change from reloading a page already on its way out.
    if (controlled && !reloading) {
      reloading = true;
      window.location.reload();
    }
    controlled = true;
  });

  const registration = await container.register(`${import.meta.env.BASE_URL}sw.js`);

  function applyUpdate(): void {
    const { waiting } = registration;
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    // Nothing is waiting any more, so reloading is all that is left to do.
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
