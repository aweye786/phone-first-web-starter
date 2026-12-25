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
    // Focusable by script only, for when the form is submitted.
    const status = h('p', { class: 'muted', role: 'status', tabindex: '-1' });
    const form = h(
      'form',
      { role: 'search' },
      h('label', { for: 'search-input' }, 'Search fruit'),
      input,
    );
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

    // Placeholder: the list already filters as you type, so submitting only puts
    // the on-screen keyboard away and moves to the result count. If your search
    // is too costly to run on every keystroke, run it here.
    form.addEventListener('submit', (event) => {
      event.preventDefault(); // There is no server to send the form to.
      status.focus();
    });

    container.append(form, status, results);
    return undefined;
  },
};
