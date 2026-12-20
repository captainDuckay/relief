import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
} from '@angular/core';
import { ReliefEnvironment } from '../../core/environment';
import { readPitch } from '../../core/painter';
import { tileGeometry } from '../../core/functions';
import { ReliefTiles } from '../../tiles/tiles';
import { ReliefDragDrop } from '../drag-drop';
import { ghostBitmap, ghostPoint, highlightBitmap, highlightBox } from '../functions';

/**
 * Draws the drag in progress: the dotted ghost of what is dragged, and a
 * tiled frame round the target it would land on. Place it once on the
 * plane that holds the windows, so it floats above all of them.
 */
@Component({
  selector: 'rl-drag-layer',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  templateUrl: './drag-layer.html',
  styleUrl: './drag-layer.css',
})
export class ReliefDragLayer {
  readonly #store = inject(ReliefDragDrop);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);

  readonly #attached = inject(DestroyRef).onDestroy(this.#store.attachLayer());

  protected readonly _drag = this.#store.drag;

  readonly #tile = computed(() => {
    this.#env.version();
    return tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
  });

  readonly #targetBox = computed(() => {
    this.#store.drag();
    return this.#store.overTarget()?.element.getBoundingClientRect() ?? null;
  });

  protected readonly _ghost = computed(() => {
    const drag = this.#store.drag();
    return drag ? ghostBitmap(drag.item) : null;
  });

  protected readonly _ghostAt = computed(() => {
    const drag = this.#store.drag();
    if (!drag) return null;
    const target = drag.mode === 'keyboard' ? this.#targetBox() : null;
    return ghostPoint(drag.point, target, this.#tile());
  });

  protected readonly _highlight = computed(() => {
    const box = this.#targetBox();
    if (!box) return null;
    const tile = this.#tile();
    const at = highlightBox(box, tile);
    return {
      left: at.left,
      top: at.top,
      bitmap: highlightBitmap(Math.round(at.width / tile), Math.round(at.height / tile)),
    };
  });
}
