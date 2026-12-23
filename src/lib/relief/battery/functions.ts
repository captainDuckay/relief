import { ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';

const CELL = { x: 2, y: 5, width: 6, height: 2 } as const;
const FULL = 100;

/** How many of the cell's columns are filled; a battery that is not empty always shows one. */
export function filledColumns(level: number): number {
  const share = Math.min(1, Math.max(0, level / FULL));
  return share ? Math.max(1, Math.round(share * CELL.width)) : 0;
}

/** A battery filled to its level, or with a bolt cut out of it while it charges. */
export function drawBattery(level: number, charging: boolean): Bitmap {
  const b = new Bitmap(ICON_SIZE, ICON_SIZE);
  b.blit(icon('battery'), 0, 0);
  b.fillRect(CELL.x, CELL.y, CELL.width, CELL.height, 0);
  if (charging) {
    b.line(5, 1, 3, 5);
    b.line(6, 1, 4, 5);
    b.hline(3, 5, 4);
    b.hline(3, 6, 4);
    b.line(6, 6, 4, 10);
    b.line(5, 6, 3, 10);
    return b;
  }
  return b.fillRect(CELL.x, CELL.y, filledColumns(level), CELL.height);
}

export function batteryLabel(level: number, charging: boolean): string {
  return `Battery ${Math.round(level)}%${charging ? ', charging' : ''}`;
}
