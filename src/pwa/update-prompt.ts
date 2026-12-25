import { removeKeepingFocus } from '../ui/focus';
import { createNotice } from '../ui/notice';

export function showUpdatePrompt(container: HTMLElement, applyUpdate: () => void): void {
  function close(prompt: Element): void {
    removeKeepingFocus(prompt, () => {
      prompt.remove();
    });
  }

  // Several updates can arrive while the app is open; keep only one prompt.
  const previous = container.querySelector('[data-update-prompt]');
  if (previous) close(previous);

  const notice = createNotice({
    message: 'An update is available.',
    actions: [
      {
        label: 'Later',
        onClick: () => {
          close(notice);
        },
      },
      { label: 'Reload', primary: true, onClick: applyUpdate },
    ],
  });
  notice.dataset.updatePrompt = '';
  container.prepend(notice);
}
