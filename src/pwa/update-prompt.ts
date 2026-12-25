import { createNotice } from '../ui/notice';

export function showUpdatePrompt(container: HTMLElement, applyUpdate: () => void): void {
  // Several updates can arrive while the app is open; keep only one prompt.
  container.querySelector('[data-update-prompt]')?.remove();

  const notice = createNotice({
    message: 'An update is available.',
    actions: [
      {
        label: 'Later',
        onClick: () => {
          notice.remove();
        },
      },
      { label: 'Reload', primary: true, onClick: applyUpdate },
    ],
  });
  notice.dataset.updatePrompt = '';
  container.prepend(notice);
}
