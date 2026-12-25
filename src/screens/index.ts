import { home } from './home';
import { profile } from './profile';
import type { Screen } from './screen';
import { search } from './search';
import { settings } from './settings';

/** The tabs, in order. The first is the home screen. */
export const screens: readonly [Screen, ...Screen[]] = [home, search, profile, settings];
