import { IOS_INSTALL_HINT } from '../pwa/install-banner';
import type { InstallController } from '../pwa/install';
import type { ThemeController, ThemePreference } from '../theme/theme';
import { h } from '../ui/dom';
import { removeKeepingFocus } from '../ui/focus';
import type { Screen } from './screen';

const THEME_OPTIONS: [ThemePreference, string][] = [
  ['system', 'Match device'],
  ['light', 'Light'],
  ['dark', 'Dark'],
];

export const settings: Screen = {
  path: '/settings',
  title: 'Settings',
  icon: 'settings',
  render(container, { theme, install }) {
    const appearance = themePicker(theme);
    const installation = installSection(install);
    container.append(appearance.element, installation.element);

    return () => {
      appearance.destroy();
      installation.destroy();
    };
  },
};

function themePicker(theme: ThemeController) {
  const options = THEME_OPTIONS.map(([value, label]) => {
    const input = h('input', { type: 'radio', name: 'theme', value });
    input.addEventListener('change', () => {
      theme.setPreference(value);
    });
    return { value, input, element: h('label', { class: 'option' }, input, label) };
  });

  // The header button can change the theme while this screen is open.
  function update(): void {
    for (const { value, input } of options) input.checked = value === theme.preference();
  }
  update();

  return {
    element: h(
      'fieldset',
      { class: 'card' },
      h('legend', {}, 'Appearance'),
      ...options.map((option) => option.element),
    ),
    destroy: theme.subscribe(update),
  };
}

function installSection(install: InstallController) {
  const body = h('div');

  // Pressing "Install app" replaces the button that has focus.
  function replaceBody(content: HTMLElement): void {
    removeKeepingFocus(body, () => {
      body.replaceChildren(content);
    });
  }

  function update(): void {
    const state = install.state();
    if (state === 'prompt') {
      const button = h('button', { type: 'button', class: 'button button-primary' }, 'Install app');
      button.addEventListener('click', () => void install.install());
      replaceBody(button);
      return;
    }

    const messages = {
      installed: 'This app is installed.',
      ios: IOS_INSTALL_HINT,
      // Also shown once the browser's install dialog has been used or closed.
      unavailable: 'There is no install offer at the moment. Check your browser’s menu.',
    };
    replaceBody(h('p', {}, messages[state]));
  }
  update();

  return {
    element: h('section', { class: 'card' }, h('h2', {}, 'Install'), body),
    destroy: install.subscribe(update),
  };
}
