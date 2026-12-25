import type { InstallController } from '../pwa/install';
import type { Route } from '../router/router';
import type { ThemeController } from '../theme/theme';
import type { IconName } from '../ui/icons';

/** Shared services that screens may use. */
export interface AppContext {
  theme: ThemeController;
  install: InstallController;
}

export interface Screen extends Route {
  /** Shown in the header, the tab bar and the document title. */
  title: string;
  icon: IconName;
  /**
   * Fills `container` with the screen's content. Return a function if anything
   * needs cleaning up, such as a subscription, when the user leaves.
   */
  render(container: HTMLElement, context: AppContext): (() => void) | undefined;
}
