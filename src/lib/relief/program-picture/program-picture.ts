import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';
import { BIG_ICON_SIZE } from '../core/constants';
import { Bitmap } from '../core/raster';
import { ReliefTiles } from '../tiles/tiles';

/**
 * A program's own icon, shown exactly as its makers drew it: in its own
 * colours, without tiles, tint or shadow. Relief draws what is around it,
 * never the picture. When it cannot be loaded, the `fallback` is drawn in
 * tiles instead. Decorative: what holds it says the program's name.
 */
@Component({
  selector: 'rl-program-picture',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--rl-picture-size]': 'size()' },
  templateUrl: './program-picture.html',
  styleUrl: './program-picture.css',
})
export class ReliefProgramPicture {
  /** The address of the picture. */
  readonly src = input.required<string>();
  /** Drawn when the picture cannot be loaded. */
  readonly fallback = input<Bitmap | null>(null);
  /** Side of the picture in tiles. */
  readonly size = input(BIG_ICON_SIZE, { transform: numberAttribute });

  protected readonly _failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly _drawn = computed(() => (this._failed() ? this.fallback() : null));
}
