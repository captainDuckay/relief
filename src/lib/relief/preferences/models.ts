import { Signal } from '@angular/core';

/** What a pane needs from the `rl-preferences` it is in. */
export interface PreferencesContext {
  readonly id: string;
  /** The id of the pane shown. */
  readonly current: Signal<string>;
}

/** What the sidebar search looks at in a pane. */
export interface PaneSearchable {
  readonly label: string;
  readonly keywords: readonly string[];
}
