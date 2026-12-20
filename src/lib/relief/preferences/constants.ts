import { InjectionToken } from '@angular/core';
import { PreferencesContext } from './models';

/** Lets each `section[rl-preferences-pane]` see which pane its `rl-preferences` shows. */
export const PREFERENCES = new InjectionToken<PreferencesContext>('PREFERENCES');
