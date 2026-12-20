import { Bitmap, PATTERNS, icon } from '../../../../lib/relief';
import {
  PAINT_TOOLS,
  PALETTE_CELL,
  PALETTE_COLUMNS,
  PALETTE_ROWS,
  SWATCHES,
  SWATCH_HEIGHT,
  SWATCH_WIDTH,
} from './constants';

const ICON_INSET = 3;
const SWATCH_GAP = 2;

export function paletteBitmap(chosen: number): Bitmap {
  const cell = PALETTE_CELL;
  const b = new Bitmap(cell * PALETTE_COLUMNS + 1, cell * PALETTE_ROWS + 1);
  b.frameRect(0, 0, b.width, b.height);
  for (let c = 1; c < PALETTE_COLUMNS; c++) b.vline(c * cell, 0, b.height);
  for (let r = 1; r < PALETTE_ROWS; r++) b.hline(0, r * cell, b.width);
  PAINT_TOOLS.forEach((name, i) => {
    const x = (i % PALETTE_COLUMNS) * cell;
    const y = Math.floor(i / PALETTE_COLUMNS) * cell;
    const on = i === chosen;
    if (on) b.fillRect(x + 1, y + 1, cell - 1, cell - 1);
    b.blit(icon(name), x + ICON_INSET, y + ICON_INSET, on ? 'clear' : 'or');
  });
  return b;
}

export function swatchesBitmap(chosen: number): Bitmap {
  const w = SWATCH_WIDTH;
  const h = SWATCH_HEIGHT;
  const b = new Bitmap(SWATCHES.length * (w + SWATCH_GAP) + 1, h + 4);
  SWATCHES.forEach((name, i) => {
    const x = i * (w + SWATCH_GAP) + 1;
    b.frameRect(x, 1, w, h + 2);
    b.fillPattern(x + 2, 3, w - 4, h - 2, PATTERNS[name]);
    if (i === chosen) b.frameRect(x - 1, 0, w + 2, h + 4);
  });
  return b;
}
