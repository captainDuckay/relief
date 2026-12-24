import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  output,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefWindowManager } from './window-manager';

/**
 * The desktop: a plane that holds windows and icons. It owns their stacking
 * order and focus, and reports clicks on its empty background, where a
 * selection is usually dropped.
 */
@Component({
  selector: 'rl-desktop',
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

  protected _onPointerDown(event: PointerEvent): void {
    if (event.target === this.#host) this.background.emit();
  }
}
