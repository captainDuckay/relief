import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { TilePoint } from '../window/models';
import { ReliefDisplayBox } from './display-box/display-box';
import { mapBox, mapScale, settled } from './functions';
import { DisplayPlace } from './models';
import { DisplaySide } from './types';

/**
 * A map of the screens of a computer, each as large as it is next to the
 * others. Click one to choose it, drag it to where it stands on the desk, or
 * put it on a side of the others with the arrow keys. Screens always touch,
 * so the pointer can go from each to the next. The one with the menu bar has
 * a line for it.
 */
@Component({
  selector: 'rl-display-map',
  imports: [ReliefDisplayBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[style.--rl-map-height]': 'height()',
  },
  templateUrl: './display-map.html',
  styleUrl: './display-map.css',
})
export class ReliefDisplayMap {
  readonly displays = model.required<readonly DisplayPlace[]>();
  /** The id of the chosen display. */
  readonly selected = model('');
  readonly label = input('Displays');
  /** Height of the map in tiles; it is as wide as the room it gets. */
  readonly height = input(90, { transform: numberAttribute });

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  protected readonly _scale = computed(() =>
    mapScale(this.displays(), this.#space()[0], this.height()),
  );
  protected readonly _boxes = computed(() => {
    const scale = this._scale();
    return scale
      ? this.displays().map((display) => ({ display, box: mapBox(display, scale) }))
      : [];
  });

  protected _drop(display: DisplayPlace, offset: TilePoint): void {
    const scale = this._scale();
    if (!scale) return;
    const x = display.x + offset.x * scale.pixelsPerTile;
    const y = display.y + offset.y * scale.pixelsPerTile;
    this.displays.set(settled(this.displays(), { ...display, x, y }));
  }

  protected _send(display: DisplayPlace, side: DisplaySide): void {
    this.selected.set(display.id);
    this.displays.set(settled(this.displays(), display, [side]));
  }
}
