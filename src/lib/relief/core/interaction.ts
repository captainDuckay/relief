import { Directive, signal } from '@angular/core';
import { isActivationKey } from './functions';

/**
 * Tracks hover, press and keyboard focus for a control, and exposes them as
 * CSS custom properties so the tile canvases can lift and sink without a
 * repaint: `--rl-hover` and `--rl-press` are 0 or 1.
 */
@Directive({
  selector: '[rlInteraction]',
  exportAs: 'rlInteraction',
  host: {
    '(pointerenter)': 'hovered.set(true)',
    '(pointerleave)': 'hovered.set(false); pressed.set(false)',
    '(pointerdown)': '_onPointerDown($event)',
    '(pointerup)': 'pressed.set(false)',
    '(pointercancel)': 'pressed.set(false)',
    '(keydown)': '_onKeyDown($event)',
    '(keyup)': '_onKeyUp($event)',
    '(focusin)': '_onFocusIn($event)',
    '(focusout)': 'focusVisible.set(false); pressed.set(false)',
    '[style.--rl-hover]': 'hovered() ? 1 : 0',
    '[style.--rl-press]': 'pressed() ? 1 : 0',
  },
})
export class ReliefInteraction {
  readonly hovered = signal(false);
  readonly pressed = signal(false);
  readonly focusVisible = signal(false);

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button === 0) this.pressed.set(true);
  }

  protected _onKeyDown(event: KeyboardEvent): void {
    if (isActivationKey(event.key)) this.pressed.set(true);
    this.focusVisible.set(true);
  }

  protected _onKeyUp(event: KeyboardEvent): void {
    if (isActivationKey(event.key)) this.pressed.set(false);
  }

  protected _onFocusIn(event: FocusEvent): void {
    const target = event.target as HTMLElement | null;
    this.focusVisible.set(!!target?.matches?.(':focus-visible'));
  }
}
