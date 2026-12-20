import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { ReliefTiles } from '../tiles/tiles';
import { sketchBitmap } from './functions';
import { Stroke } from './types';

/**
 * Freehand drawing in one bit: strokes laid down with a square pen, up to
 * `drawn` pixels of their length, so a drawing can be watched as it is made.
 */
@Component({
  selector: 'rl-sketch',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'img', '[attr.aria-label]': 'label() || null' },
  templateUrl: './sketch.html',
  styleUrl: './sketch.css',
})
export class ReliefSketch {
  readonly strokes = input<readonly Stroke[]>([]);
  readonly width = input(120, { transform: numberAttribute });
  readonly height = input(60, { transform: numberAttribute });
  /** Pixels of stroke drawn so far. Infinity draws everything. */
  readonly drawn = input(Infinity);
  readonly pen = input(2, { transform: numberAttribute });
  readonly label = input('');
  /** Draw a one-pixel frame around the drawing area. */
  readonly framed = input(false, { transform: booleanAttribute });

  protected readonly _bitmap = computed(() =>
    sketchBitmap({
      width: this.width(),
      height: this.height(),
      strokes: this.strokes(),
      drawn: this.drawn(),
      pen: this.pen(),
      framed: this.framed(),
    }),
  );
}
