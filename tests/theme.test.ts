import { describe, expect, it, vi } from 'vitest';
import indexHtml from '../index.html?raw';
import { createSafeStore } from '../src/lib/storage';
import {
  createThemeController,
  parsePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
} from '../src/theme/theme';
import { memoryStore } from './fakes';

function setup({ saved, systemIsDark = false }: { saved?: string; systemIsDark?: boolean } = {}) {
  const root = { dataset: {} as Record<string, string | undefined> };
  const store = memoryStore(saved ? { [THEME_STORAGE_KEY]: saved } : {});
  let onSystemChange = (): void => undefined;
  const systemDark = {
    matches: systemIsDark,
    addEventListener: (_type: 'change', listener: () => void) => {
      onSystemChange = listener;
    },
  };
  const theme = createThemeController({ root, store, systemDark });

  return {
    root,
    store,
    theme,
    setSystemDark: (value: boolean) => {
      systemDark.matches = value;
      onSystemChange();
    },
  };
}

describe('theme logic', () => {
  it('treats missing or unrecognised saved values as "system"', () => {
    expect(parsePreference(null)).toBe('system');
    expect(parsePreference('purple')).toBe('system');
    expect(parsePreference('dark')).toBe('dark');
  });

  it('lets an explicit choice override the device', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
  });
});

describe('theme controller', () => {
  it('follows the device until the user chooses', () => {
    const { root, theme, setSystemDark } = setup();
    const listener = vi.fn();
    theme.subscribe(listener);

    setSystemDark(true);

    expect(theme.theme()).toBe('dark');
    expect(root.dataset.theme).toBeUndefined();
    expect(listener).toHaveBeenCalledOnce();
  });

  it('restores a saved choice', () => {
    const { root, theme } = setup({ saved: 'dark' });

    expect(theme.theme()).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
  });

  it('toggles away from what is on screen and saves the choice', () => {
    const { root, store, theme } = setup({ systemIsDark: true });

    theme.toggle();

    expect(root.dataset.theme).toBe('light');
    expect(store.get(THEME_STORAGE_KEY)).toBe('light');
  });

  it('can go back to following the device', () => {
    const { root, theme } = setup({ saved: 'dark' });

    theme.setPreference('system');

    expect(root.dataset.theme).toBeUndefined();
    expect(theme.theme()).toBe('light');
  });
});

describe('safe storage', () => {
  it('does not throw when storage is blocked', () => {
    const store = createSafeStore(() => {
      throw new Error('SecurityError');
    });

    expect(store.get('key')).toBeNull();
    expect(() => {
      store.set('key', 'value');
    }).not.toThrow();
  });
});

describe('index.html', () => {
  it('reads the same storage key as the app', () => {
    expect(indexHtml).toContain(`localStorage.getItem('${THEME_STORAGE_KEY}')`);
  });
});
