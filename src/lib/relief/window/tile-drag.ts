import { Directive, ElementRef, inject, output } from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { ClientPoint } from '../core/models';
import { readPitch } from '../core/painter';
import { tileGeometry } from '../core/functions';
import { tileOffset } from './functions';
import { TilePoint } from './models';

/**
 * Turns a drag with the primary button into whole tiles: it reports how far
 * the pointer has moved from where it was pressed, rounded to tiles.
 */
@Directive({
  selector: '[rlTileDrag]',
  host: {
    '(pointerdown)': '_onPointerDown($event)',
    '(pointermove)': '_onPointerMove($event)',
    '(pointerup)': '_onPointerEnd($event)',
    '(pointercancel)': '_onPointerEnd($event)',
  },
})
export class ReliefTileDrag {
  /** The primary button went down on the host, at this point of the screen. */
  readonly tileDragStart = output<ClientPoint>();
  /** The pointer moved; the distance from the press, in whole tiles. */
  readonly tileDragMove = output<TilePoint>();
  /** The button came up again, or the drag was taken away. */
  readonly tileDragEnd = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  #press: ClientPoint | null = null;

  protected _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.#host.setPointerCapture?.(event.pointerId);
    this.#press = { clientX: event.clientX, clientY: event.clientY };
    this.tileDragStart.emit(this.#press);
  }

  protected _onPointerMove(event: PointerEvent): void {
    if (!this.#press) return;
    const tileSize = tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
    this.tileDragMove.emit(tileOffset(this.#press, event, tileSize));
  }

  protected _onPointerEnd(event: PointerEvent): void {
    if (this.#host.hasPointerCapture?.(event.pointerId)) {
      this.#host.releasePointerCapture(event.pointerId);
    }
    if (!this.#press) return;
    this.#press = null;
    this.tileDragEnd.emit();
  }
}
