import { h } from '../ui/dom';
import type { Screen } from './screen';

// Sample data. Replace it with your own source.
const ITEMS = ['Apples', 'Bananas', 'Cherries', 'Dates', 'Elderberries', 'Figs', 'Grapes'];

export const search: Screen = {
  path: '/search',
  title: 'Search',
  icon: 'search',
  render(container) {
    const input = h('input', {
      id: 'search-input',
      type: 'search',
      class: 'field',
      autocomplete: 'off',
      enterkeyhint: 'search',
    });
    const status = h('p', { class: 'muted', role: 'status' });
    const results = h('ul', { class: 'list' });

    function update(): void {
      const query = input.value.trim().toLowerCase();
      const matches = ITEMS.filter((item) => item.toLowerCase().includes(query));
      results.replaceChildren(...matches.map((item) => h('li', {}, item)));
      results.hidden = matches.length === 0;
      status.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`;
    }

    input.addEventListener('input', update);
    update();

    container.append(h('label', { for: 'search-input' }, 'Search fruit'), input, status, results);
    return undefined;
  },
};
