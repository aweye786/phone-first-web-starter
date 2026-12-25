import { createEmitter } from '../lib/emitter';
import type { KeyValueStore } from '../lib/storage';

export type Theme = 'light' | 'dark';
export type ThemePreference = Theme | 'system';

/** Also read by the inline script in index.html; a test keeps the two in step. */
export const THEME_STORAGE_KEY = 'phone-first:theme';

export function parsePreference(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference !== 'system') return preference;
  return systemPrefersDark ? 'dark' : 'light';
}

export interface ThemeEnvironment {
  /** The element that receives `data-theme`, normally `<html>`. */
  root: { dataset: Record<string, string | undefined> };
  store: KeyValueStore;
  /** The `(prefers-color-scheme: dark)` media query. */
  systemDark: {
    matches: boolean;
    addEventListener(type: 'change', listener: () => void): void;
  };
}

export type ThemeController = ReturnType<typeof createThemeController>;

export function createThemeController({ root, store, systemDark }: ThemeEnvironment) {
  const changes = createEmitter();
  let preference = parsePreference(store.get(THEME_STORAGE_KEY));

  function apply(): void {
    // With no attribute, the stylesheet follows prefers-color-scheme by itself.
    if (preference === 'system') delete root.dataset.theme;
    else root.dataset.theme = preference;
    changes.emit();
  }

  function setPreference(next: ThemePreference): void {
    preference = next;
    store.set(THEME_STORAGE_KEY, next);
    apply();
  }

  const theme = (): Theme => resolveTheme(preference, systemDark.matches);

  systemDark.addEventListener('change', () => {
    if (preference === 'system') changes.emit();
  });
  apply();

  return {
    preference: (): ThemePreference => preference,
    /** The theme on screen right now. */
    theme,
    setPreference,
    toggle: (): void => {
      setPreference(theme() === 'dark' ? 'light' : 'dark');
    },
    subscribe: changes.subscribe,
  };
}
