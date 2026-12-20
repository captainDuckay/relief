import { Directive, input, model, output } from '@angular/core';
import { dismissesSheet, sheetDragOffset } from '../functions';

const DRAG_SLOP_PX = 4;

/**
 * The grip of a bottom sheet: a tap closes the sheet, and a drag moves it
 * down until a long enough pull lets it go.
 */
@Directive({
  selector: 'button[rlSheetGrip]',
  host: {
    '(click)': '_onClick()',
    '(pointerdown)': '_onPointerDown($event)',
    '(pointermove)': '_onPointerMove($event)',
    '(pointerup)': '_onPointerUp()',
    '(pointercancel)': 'offset.set(null)',
  },
})
export class ReliefSheetGrip {
  /** The panel being dragged, measured to decide whether a pull closes it. */
  readonly sheetPanel = input.required<HTMLElement>();
  /** How far the sheet is dragged down, in CSS pixels; null when not dragging. */
  readonly offset = model<number | null>(null);
  /** Emits when a tap or a long enough pull asks the sheet to close. */
  readonly dismissed = output<void>();

  #startY = 0;
  #moved = false;

  protected _onClick(): void {
    if (!this.#moved) this.dismissed.emit();
    this.#moved = false;
  }

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    this.#startY = event.clientY;
    this.#moved = false;
    this.offset.set(0);
  }

  protected _onPointerMove(event: PointerEvent): void {
    if (this.offset() === null) return;
    const dy = event.clientY - this.#startY;
    if (Math.abs(dy) > DRAG_SLOP_PX) this.#moved = true;
    this.offset.set(sheetDragOffset(dy));
  }

  protected _onPointerUp(): void {
    const offset = this.offset();
    if (offset === null) return;
    const height = this.sheetPanel().getBoundingClientRect().height;
    if (dismissesSheet(offset, height)) this.dismissed.emit();
    else this.offset.set(null);
  }
}
