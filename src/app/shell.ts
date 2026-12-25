import { hrefFor, startRouter } from '../router/router';
import type { AppContext, Screen } from '../screens/screen';
import { keepFocusClearOfDock } from '../ui/dock';
import { h } from '../ui/dom';
import { icon } from '../ui/icons';

/**
 * Builds the header, main area and tab bar inside `root`, then starts routing.
 * Returns the region above the tab bar where notices appear.
 */
export function mountShell(
  root: HTMLElement,
  screens: readonly [Screen, ...Screen[]],
  context: AppContext,
): { notices: HTMLElement } {
  const title = h('h1', { id: 'screen-title' });
  const themeButton = h('button', { type: 'button', class: 'icon-button' });
  const main = h('main', { id: 'main', tabindex: '-1', 'aria-labelledby': 'screen-title' });
  const notices = h('div', { class: 'notices', 'aria-live': 'polite' });

  const tabs = screens.map((screen) => ({
    screen,
    link: h(
      'a',
      { href: hrefFor(screen.path), class: 'tab' },
      icon(screen.icon),
      h('span', {}, screen.title),
    ),
  }));

  // A plain "#main" link would be read by the hash router, so move focus by hand.
  const skipLink = h('a', { href: '#main', class: 'skip-link' }, 'Skip to content');
  skipLink.addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });

  const dock = h(
    'div',
    { class: 'dock' },
    notices,
    h(
      'nav',
      { class: 'tab-bar', 'aria-label': 'Main' },
      h('ul', {}, ...tabs.map(({ link }) => h('li', {}, link))),
    ),
  );

  root.append(skipLink, h('header', { class: 'header' }, title, themeButton), main, dock);
  keepFocusClearOfDock(dock, main);

  function updateThemeButton(): void {
    const dark = context.theme.theme() === 'dark';
    themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
    themeButton.replaceChildren(icon(dark ? 'sun' : 'moon'));
    syncThemeColour();
  }
  themeButton.addEventListener('click', context.theme.toggle);
  context.theme.subscribe(updateThemeButton);
  updateThemeButton();

  let cleanUp: (() => void) | undefined;

  startRouter({
    routes: screens,
    onChange(screen, { isInitial }) {
      cleanUp?.();

      title.textContent = screen.title;
      document.title = `${screen.title} · Phone-first starter`;
      for (const tab of tabs) {
        if (tab.screen === screen) tab.link.setAttribute('aria-current', 'page');
        else tab.link.removeAttribute('aria-current');
      }

      const content = h('div', { class: 'screen' });
      cleanUp = screen.render(content, context);
      main.replaceChildren(content);

      // Tell keyboard and screen reader users that the page changed, but do not
      // take focus on first load.
      if (!isInitial) {
        window.scrollTo(0, 0);
        main.focus({ preventScroll: true });
      }
    },
  });

  return { notices };
}

/** Matches the browser's toolbar colour to the header, whichever theme is on. */
function syncThemeColour(): void {
  const colour = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
}
