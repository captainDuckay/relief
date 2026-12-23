import { InjectionToken } from '@angular/core';

/** How long a minute without use is, in milliseconds. Shorter in tests. */
export const IDLE_MINUTE_MS = new InjectionToken<number>('A minute without use', {
  providedIn: 'root',
  factory: () => 60_000,
});

/** What counts as somebody being there. */
export const USES = ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart'] as const;
