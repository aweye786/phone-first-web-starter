import { h } from '../ui/dom';
import type { Screen } from './screen';

// Placeholder details. Replace them with data from your own app.
const DETAILS = [
  ['Name', 'Sample User'],
  ['Email', 'sample@example.com'],
  ['Member since', 'January 2026'],
] as const;

export const profile: Screen = {
  path: '/profile',
  title: 'Profile',
  icon: 'profile',
  render(container) {
    container.append(
      h('div', { class: 'avatar', 'aria-hidden': 'true' }, 'SU'),
      h(
        'dl',
        { class: 'card details' },
        ...DETAILS.map(([term, value]) =>
          h('div', {}, h('dt', { class: 'muted' }, term), h('dd', {}, value)),
        ),
      ),
    );
    return undefined;
  },
};
