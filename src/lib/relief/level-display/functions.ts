import { ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { LevelReading } from './models';

const STEPS = 16;
const STEP_WIDTH = 4;
const STEP_GAP = 2;
const STEP_HEIGHT = 8;
const PADDING_X = 10;
const PADDING_Y = 8;
const ICON_GAP = 8;
const RADIUS = 6;
const FULL = 100;

/** How many steps of the bar a level fills; anything above nothing fills one. */
export function filledSteps(value: number): number {
  const share = Math.min(1, Math.max(0, value / FULL));
  return share ? Math.max(1, Math.round(share * STEPS)) : 0;
}

/** The panel: an icon and a bar of steps, the ones not reached standing as dots. */
export function drawLevel({ icon: name, value }: LevelReading): Bitmap {
  const barX = PADDING_X + ICON_SIZE + ICON_GAP;
  const width = barX + STEPS * (STEP_WIDTH + STEP_GAP) - STEP_GAP + PADDING_X;
  const height = ICON_SIZE + 2 * PADDING_Y;
  const b = new Bitmap(width + 1, height + 1);
  b.frameRound(0, 0, width, height, RADIUS, 1);
  b.hline(RADIUS, height, width - RADIUS - 2);
  b.vline(width, RADIUS, height - RADIUS - 2);
  b.blit(icon(name), PADDING_X, PADDING_Y);
  const top = PADDING_Y + (ICON_SIZE - STEP_HEIGHT) / 2;
  const filled = filledSteps(value);
  for (let step = 0; step < STEPS; step++) {
    const x = barX + step * (STEP_WIDTH + STEP_GAP);
    if (step < filled) b.fillRect(x, top, STEP_WIDTH, STEP_HEIGHT);
    else b.fillRect(x + 1, top + STEP_HEIGHT / 2 - 1, 2, 2);
  }
  return b;
}
