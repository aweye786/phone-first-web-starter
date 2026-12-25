import { h } from '../ui/dom';
import type { Screen } from './screen';

const FEATURES = [
  ['App shell', 'A sticky header and bottom tab bar that respect notches and home indicators.'],
  ['Offline', 'The app shell is cached after the first visit.'],
  ['Install', 'An install offer where the browser supports it, and a hint on iOS.'],
  ['Themes', 'Light and dark, following your device unless you choose otherwise.'],
] as const;

export const home: Screen = {
  path: '/',
  title: 'Home',
  icon: 'home',
  render(container) {
    container.append(
      h('p', { class: 'lead' }, 'A starting point for your phone-first web app.'),
      h(
        'ul',
        { class: 'card-list' },
        ...FEATURES.map(([name, description]) =>
          h('li', { class: 'card' }, h('h2', {}, name), h('p', {}, description)),
        ),
      ),
    );
    return undefined;
  },
};
