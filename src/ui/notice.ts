import { h } from './dom';

export interface NoticeAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

/** A small card with a message and buttons, shown above the tab bar. */
export function createNotice(options: { message: string; actions: NoticeAction[] }): HTMLElement {
  const buttons = options.actions.map(({ label, onClick, primary }) => {
    const button = h(
      'button',
      { type: 'button', class: primary ? 'button button-primary' : 'button' },
      label,
    );
    button.addEventListener('click', onClick);
    return button;
  });

  return h(
    'div',
    { class: 'notice' },
    h('p', {}, options.message),
    h('div', { class: 'notice-actions' }, ...buttons),
  );
}
