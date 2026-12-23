import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ReliefInteraction } from '../../core/interaction';
import { ReliefTiles } from '../../tiles/tiles';
import { TilePoint } from '../../window/models';
import { ReliefTileDrag } from '../../window/tile-drag';
import { drawDisplayBox, sideForKey } from '../functions';
import { DisplayPlace, MapBox } from '../models';
import { DisplaySide } from '../types';

/** One display on the map: a button to choose it, that can be dragged. */
@Component({
  selector: 'button[rl-display-box]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    { directive: ReliefTileDrag, outputs: ['tileDragMove', 'tileDragEnd'] },
    ReliefInteraction,
  ],
  host: {
    type: 'button',
    '[attr.aria-label]': 'display().label',
    '[attr.aria-pressed]': 'selected()',
    '[style.--rl-box-x]': '_left()',
    '[style.--rl-box-y]': '_top()',
    '[class.dragged]': 'offset() !== null',
    '(tileDragMove)': 'offset.set($event)',
    '(tileDragEnd)': '_drop()',
    '(keydown)': '_onKey($event)',
  },
  template: `<rl-tiles [bitmap]="_bitmap()" />`,
  styleUrl: './display-box.css',
})
export class ReliefDisplayBox {
  readonly display = input.required<DisplayPlace>();
  readonly box = input.required<MapBox>();
  readonly selected = input(false);
  /** Let go after being dragged this far, in tiles. */
  readonly dropped = output<TilePoint>();
  /** An arrow key asked for a side of the others. */
  readonly sent = output<DisplaySide>();

  protected readonly offset = signal<TilePoint | null>(null);
  readonly #interaction = inject(ReliefInteraction);
  protected readonly _left = computed(() => this.box().x + (this.offset()?.x ?? 0));
  protected readonly _top = computed(() => this.box().y + (this.offset()?.y ?? 0));
  protected readonly _bitmap = computed(() =>
    drawDisplayBox(this.display(), this.box(), {
      selected: this.selected(),
      focusVisible: this.#interaction.focusVisible(),
    }),
  );

  protected _drop(): void {
    const offset = this.offset();
    this.offset.set(null);
    if (offset && (offset.x || offset.y)) this.dropped.emit(offset);
  }

  protected _onKey(event: KeyboardEvent): void {
    const side = sideForKey(event.key);
    if (!side) return;
    event.preventDefault();
    this.sent.emit(side);
  }
}
