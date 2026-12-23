import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  output,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { paperClip } from '../core/paper';
import { ReliefTiles } from '../tiles/tiles';
import { drawLanding, tileLength } from '../window/functions';
import { ReliefWindowManager } from './window-manager';

/**
 * The desktop: a plane that holds windows and icons. It owns their stacking
 * order and focus, and reports clicks on its empty background, where a
 * selection is usually dropped. While a window is dragged to its edge it
 * shows where the window would land.
 */
@Component({
  selector: 'rl-desktop',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ReliefWindowManager],
  host: { '(pointerdown)': '_onPointerDown($event)' },
  templateUrl: './desktop.html',
  styleUrl: './desktop.css',
})
export class ReliefDesktop {
  /** The empty desktop was pressed. */
  readonly background = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #manager = inject(ReliefWindowManager);
  readonly #space = measureInTiles(this.#host, inject(ReliefEnvironment));

  // A field, not a constructor: the story test runner loses inputs of
  // components that set things up in their constructor.
  readonly #reportSize = effect(() => this.#manager.size.set(this.#space()));

  /** Beneath the dragged window, over all the others. */
  protected readonly _landing = computed(() => {
    const frame = this.#manager.landing();
    if (!frame) return null;
    const bitmap = drawLanding(frame);
    return {
      bitmap,
      paperClip: paperClip(bitmap),
      left: tileLength(frame.x),
      top: tileLength(frame.y),
      layer: this.#manager.z(this.#manager.active() ?? ''),
    };
  });

  protected _onPointerDown(event: PointerEvent): void {
    if (event.target === this.#host) this.background.emit();
  }
}
