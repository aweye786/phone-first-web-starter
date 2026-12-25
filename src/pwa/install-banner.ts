import { removeKeepingFocus } from '../ui/focus';
import { createNotice } from '../ui/notice';
import type { InstallController } from './install';

export const IOS_INSTALL_HINT = 'Open the Share menu, then choose “Add to Home Screen”.';

/** Shows an install offer in `container` while one is worth making. */
export function mountInstallBanner(container: HTMLElement, install: InstallController): void {
  let notice: HTMLElement | null = null;

  function update(): void {
    const previous = notice;
    if (previous) {
      removeKeepingFocus(previous, () => {
        previous.remove();
      });
    }
    notice = null;
    if (!install.shouldAnnounce()) return;

    const dismiss = { label: 'Not now', onClick: install.dismiss };
    notice =
      install.state() === 'ios'
        ? createNotice({ message: IOS_INSTALL_HINT, actions: [dismiss] })
        : createNotice({
            message: 'Install this app for quick access from your home screen.',
            actions: [
              dismiss,
              { label: 'Install', primary: true, onClick: () => void install.install() },
            ],
          });
    container.append(notice);
  }

  install.subscribe(update);
  update();
}
