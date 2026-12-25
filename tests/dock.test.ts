import { afterEach, describe, expect, it, vi } from 'vitest';
import baseCss from '../src/styles/base.css?raw';
import { keepFocusClearOfDock } from '../src/ui/dock';
import { FakePage } from './fakes';

const VIEWPORT_HEIGHT = 700;
/** The dock holds a notice and the tab bar, so it covers everything below 550. */
const DOCK = { top: 550, height: 150 };

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  const page = new FakePage();
  const properties = new Map<string, string>();
  let resize = (): void => undefined;

  vi.stubGlobal('document', page);
  Object.assign(page, {
    documentElement: {
      style: { setProperty: (name: string, value: string) => properties.set(name, value) },
    },
  });
  vi.stubGlobal('window', { innerHeight: VIEWPORT_HEIGHT });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe(): void {
        // The test calls `resize` itself.
      }
    },
  );

  const dock = page.createElement('div');
  page.body.append(dock);
  Object.assign(dock, { getBoundingClientRect: () => DOCK });
  keepFocusClearOfDock(dock as unknown as HTMLElement, page.main as unknown as HTMLElement);

  /** A focused control in the main content, `top` pixels down the viewport. */
  function focusControlAt(top: number) {
    const scrollIntoView = vi.fn();
    const control = page.createElement('input');
    Object.assign(control, {
      getBoundingClientRect: () => ({ top, bottom: top + 44 }),
      scrollIntoView,
    });
    page.main.append(control);
    control.focus();
    return scrollIntoView;
  }

  return {
    page,
    properties,
    resize: () => {
      resize();
    },
    focusControlAt,
  };
}

describe('the dock and focus', () => {
  it('publishes the height of everything fixed at the bottom', () => {
    const { properties, resize } = setup();

    resize();

    expect(properties.get('--dock-height')).toBe('150px');
  });

  it('is what focus scrolling allows for', () => {
    expect(baseCss).toMatch(/scroll-padding-bottom: var\(\s*--dock-height,/);
  });

  it('brings a focused control out from behind a notice', () => {
    const { resize, focusControlAt } = setup();
    const scrollIntoView = focusControlAt(600);

    resize();

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
  });

  it.each([
    ['in clear view', 200],
    ['scrolled off the screen', 900],
  ])('does not scroll when the focused control is %s', (_where, top) => {
    const { resize, focusControlAt } = setup();
    const scrollIntoView = focusControlAt(top);

    resize();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not scroll to the main content itself, which is focused on navigation', () => {
    const { page, resize } = setup();
    const scrollIntoView = vi.fn();
    Object.assign(page.main, {
      getBoundingClientRect: () => ({ top: 60, bottom: 900 }),
      scrollIntoView,
    });
    page.main.focus();

    resize();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
