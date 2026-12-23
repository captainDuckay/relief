import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { tileLength } from '../../window/functions';
import { FRAME_TILES, HANDLE_TILES } from '../constants';
import { drawFrameCorner, drawFrameSide } from '../functions';
import { ScreenArea } from '../models';

/**
 * A frame around a part of the screen, over whatever is there. It is four
 * strips of paper, and never covers what is inside it. With `corners` it has
 * the squares it can be pulled by.
 */
@Component({
  selector: 'rl-area-frame',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  templateUrl: './area-frame.html',
  styleUrl: './area-frame.css',
})
export class ReliefAreaFrame {
  readonly area = input.required<ScreenArea>();
  readonly corners = input(false);
  /** The keyboard moves it: the lines are solid. */
  readonly focused = input(false);

  protected readonly _sides = computed(() => {
    const { x, y, width, height } = this.area();
    const across = drawFrameSide(width + 2 * FRAME_TILES, false, this.focused());
    const along = drawFrameSide(height, true, this.focused());
    return [
      { id: 'top', bitmap: across, x: x - FRAME_TILES, y: y - FRAME_TILES },
      { id: 'bottom', bitmap: across, x: x - FRAME_TILES, y: y + height },
      { id: 'left', bitmap: along, x: x - FRAME_TILES, y },
      { id: 'right', bitmap: along, x: x + width, y },
    ];
  });

  protected readonly _corners = computed(() => {
    if (!this.corners()) return [];
    const { x, y, width, height } = this.area();
    const bitmap = drawFrameCorner();
    const reach = Math.floor((HANDLE_TILES + FRAME_TILES) / 2);
    return [x, x + width + FRAME_TILES].flatMap((left) =>
      [y, y + height + FRAME_TILES].map((top) => ({
        id: `${left === x}-${top === y}`,
        bitmap,
        x: left - reach,
        y: top - reach,
      })),
    );
  });

  protected readonly _tiles = tileLength;
}
