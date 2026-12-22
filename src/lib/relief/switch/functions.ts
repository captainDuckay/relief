import { FOCUS_MARGIN, FONT_METRICS } from '../core/constants';
import { contentInk, dither, focusRing } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { SwitchDrawing } from './models';

const TRACK_W = 30;
const TRACK_H = 16;
const LABEL_GAP = 6;
const THUMB_OFF_DIAMETER = 8;
const THUMB_ON_DIAMETER = 12;
const THUMB_PRESS_GROWTH = 2;
/** The tick appears only once the thumb has all but arrived. */
const TICK_FROM_TRAVEL = 0.9;
const TINY_TICK = Bitmap.fromRows(['....##', '...##.', '##.##.', '.###..', '..#...']);

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/**
 * Draws a switch at a point of its travel. The thumb grows as it travels,
 * and its position and size are whole pixels so it moves along the grid.
 */
export function drawSwitch(control: SwitchDrawing): Bitmap {
  const m = FOCUS_MARGIN;
  const { label, travel } = control;
  const textW = label ? LABEL_GAP + measureText(label) : 0;
  const b = new Bitmap(m + TRACK_W + textW + m, m + TRACK_H + m);
  const r = TRACK_H / 2;
  const press = control.pressed ? THUMB_PRESS_GROWTH : 0;
  const diameter =
    Math.round(THUMB_OFF_DIAMETER + (THUMB_ON_DIAMETER - THUMB_OFF_DIAMETER) * travel) + press;
  const cy = m + r;
  const left = m + r;
  const right = m + TRACK_W - r;
  const cx = Math.round(left + (right - left) * travel);

  if (travel >= 0.5) {
    b.fillRound(m, m, TRACK_W, TRACK_H, r);
    b.disc(cx, cy, diameter / 2, 0);
    if (travel > TICK_FROM_TRAVEL && !press)
      b.blit(TINY_TICK, cx - TINY_TICK.width / 2, cy - Math.floor(TINY_TICK.height / 2));
  } else {
    b.frameRound(m, m, TRACK_W, TRACK_H, r, 1);
    b.disc(cx, cy, diameter / 2);
  }
  if (control.disabled) dither(b, 0, 0, b.width, b.height);
  if (label)
    drawText(b, label, m + TRACK_W + LABEL_GAP, m + (TRACK_H - FONT_METRICS.ascent) / 2, {
      ink: contentInk(control.disabled),
    });
  if (control.focusVisible) focusRing(b, m, m, TRACK_W, TRACK_H, r);
  return b;
}
