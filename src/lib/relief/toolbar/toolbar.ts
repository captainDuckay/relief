import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { paperClip } from '../core/paper';
import { ReliefTiles } from '../tiles/tiles';
import { drawToolbar, toolbarFocusIndex } from './functions';
import { ToolbarOrientation, ToolbarVariant } from './types';

const MIN_SIZE = 8;
const FOCUSABLE_SELECTOR = 'button:not([disabled]), a[href], input';
const FLOATING_ELEVATION = 2.2;

/**
 * A toolbar: a row of actions for the screen or the selection.
 *
 * - `docked` runs the full width of the bottom edge, flat on the plane,
 *   under a rule. With something in the `[rl-toolbar-fab]` slot it is what
 *   used to be called a bottom app bar.
 * - `floating` is a pill raised above the content, horizontal or (with
 *   `orientation="vertical"`) standing up along an edge.
 *
 * Arrow keys move between its buttons, as in any `role="toolbar"`.
 */
@Component({
  selector: 'rl-toolbar',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'toolbar',
    '[attr.aria-label]': 'label()',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-orientation]': 'orientation()',
    '(keydown)': '_onKeydown($event)',
  },
  templateUrl: './toolbar.html',
  styleUrl: './toolbar.css',
})
export class ReliefToolbar {
  readonly label = input.required<string>();
  readonly variant = input<ToolbarVariant>('docked');
  readonly orientation = input<ToolbarOrientation>('horizontal');

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #size = measureInTiles(this.#host, inject(ReliefEnvironment));

  protected readonly _floating = computed(() => this.variant() === 'floating');
  protected readonly _bitmap = computed(() => {
    const [width, height] = this.#size();
    if (width < MIN_SIZE || height < MIN_SIZE) return null;
    return drawToolbar(this.variant(), width, height);
  });
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));
  protected readonly _elevation = computed(() => (this._floating() ? FLOATING_ELEVATION : 1));

  protected _onKeydown(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).tagName === 'INPUT') return;
    const controls = [...this.#host.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)];
    const at = controls.indexOf(document.activeElement as HTMLElement);
    const next = toolbarFocusIndex(event.key, this.orientation(), at, controls.length);
    if (next === null) return;
    event.preventDefault();
    controls[next].focus();
  }
}
