import { Directive, afterRenderEffect, inject, input, untracked } from '@angular/core';
import { ReliefWindow } from '../../../lib/relief';
import { WindowId } from '../apps/types';
import { DesktopSession } from '../session/desktop-session';

/** Lets the session raise, focus and place a window, and tells it when the window is used. */
@Directive({
  selector: 'rl-window[appSessionWindow]',
  host: { '[attr.data-window]': 'id()', '(focusin)': '_raise()', '(pointerdown)': '_raise()' },
})
export class SessionWindow {
  readonly id = input.required<WindowId>({ alias: 'appSessionWindow' });
  /** What takes the focus; the title bar when left out. */
  readonly focusTarget = input<HTMLElement>();

  readonly #session = inject(DesktopSession);
  readonly #window = inject(ReliefWindow);

  readonly #focusWhenAsked = afterRenderEffect(() => {
    if (this.#session.focusRequest()?.app !== this.id()) return;
    const target = this.focusTarget();
    if (target) target.focus();
    else this.#window.focus();
  });

  readonly #placeWhenAsked = afterRenderEffect(() => {
    const request = this.#session.placeRequest();
    if (request?.app !== this.id()) return;
    untracked(() => {
      this.#window.place(request.placement);
      this.#session.placed();
    });
  });

  protected _raise(): void {
    this.#session.raise(this.id());
  }
}
