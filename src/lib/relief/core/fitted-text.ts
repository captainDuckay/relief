import { FONT_METRICS } from './constants';
import { FittingGrid, Glyph } from './models';
import { Bitmap } from './raster';
import { TextMask } from './text-mask';
import { CellAlign } from './types';

/** Rows of a character that is taller than Relief Sans: one more above the cap line, one more below. */
export const TALL_ROWS = FONT_METRICS.glyphHeight + 2;
const TALL_RISE = 1;

/** Lines measured across each tile when counting strokes. */
const PROBES = 8;
/** Shifts tried against the grid, in tiles. */
const SHIFTS = [0, 0.25, -0.25] as const;

/** Letters: drawn thin, then every stem made two tiles wide, as in Relief Sans. */
const LETTER = { cover: 0.46, stretch: 0.95, widest: 3, wideCost: 0.6, shifts: [...SHIFTS, 0.5] };
/** How far a tail must reach below the baseline to get a row. */
const TAIL_ROUNDING = 0.2;
const SQUARE_COVERS = [0.38, 0.46, 0.3] as const;
/** An emoji is its outline and whatever is this much darker than the rest of it. */
const EMOJI_DARKER = 0.12;

const median = (counts: number[]): number =>
  counts.sort((a, b) => a - b)[Math.floor(counts.length / 2)];

const probes = (count: (at: number) => number): number =>
  median(Array.from({ length: PROBES }, (_, i) => count((i + 0.5) / PROBES)));

/** How many strokes the font drew through each row of the grid. */
const strokeRows = (mask: TextMask, grid: FittingGrid, rows: number): number[] =>
  Array.from({ length: rows }, (_, y) =>
    probes((part) => mask.strokesAcross(grid.top + (y + part) * grid.tileHeight)),
  );

const strokeColumns = (mask: TextMask, grid: FittingGrid, columns: number): number[] =>
  Array.from({ length: columns }, (_, x) =>
    probes((part) => mask.strokesDown(grid.left + (x + part) * grid.tileWidth)),
  );

/** How many separate strokes a row or a column of tiles shows. */
function drawnStrokes(length: number, isLit: (i: number) => number): number {
  let count = 0;
  for (let i = 0; i < length; i++) if (isLit(i) && (i === 0 || !isLit(i - 1))) count++;
  return count;
}

/** How many strokes were lost or grown together. */
const lostStrokes = (bitmap: Bitmap, rows: readonly number[], columns?: readonly number[]) =>
  rows.reduce(
    (lost, want, y) => lost + Math.abs(want - drawnStrokes(bitmap.width, (x) => bitmap.get(x, y))),
    0,
  ) +
  (columns ?? []).reduce(
    (lost, want, x) => lost + Math.abs(want - drawnStrokes(bitmap.height, (y) => bitmap.get(x, y))),
    0,
  );

/** Lights every tile that has enough ink under it. */
function tiled(
  mask: TextMask,
  { left, top, tileWidth, tileHeight }: FittingGrid,
  columns: number,
  rows: number,
  cover: number,
): Bitmap {
  const bitmap = new Bitmap(columns, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const [x0, y0] = [left + x * tileWidth, top + y * tileHeight];
      if (mask.cover(x0, y0, x0 + tileWidth, y0 + tileHeight) > cover) bitmap.set(x, y);
    }
  }
  return bitmap;
}

/** Makes every stroke one tile wider to the right. */
function widened(bitmap: Bitmap): Bitmap {
  return new Bitmap(bitmap.width, bitmap.height).blit(bitmap, 0, 0).blit(bitmap, 1, 0);
}

/** The bitmap without the empty columns at its sides; null when it is empty. */
function trimmed(bitmap: Bitmap): Bitmap | null {
  const isEmpty = (x: number) => !drawnStrokes(bitmap.height, (y) => bitmap.get(x, y));
  let [start, end] = [0, bitmap.width];
  while (start < end && isEmpty(start)) start++;
  while (end > start && isEmpty(end - 1)) end--;
  return end > start ? new Bitmap(end - start, bitmap.height).blit(bitmap, -start, 0) : null;
}

/** The candidate that costs least, the first of them among equals. */
function best(candidates: Iterable<{ bitmap: Bitmap; cost: number }>): Bitmap | null {
  let chosen: { bitmap: Bitmap; cost: number } | null = null;
  for (const candidate of candidates) {
    if (!chosen || candidate.cost < chosen.cost) chosen = candidate;
    if (chosen.cost === 0) break;
  }
  return chosen && trimmed(chosen.bitmap);
}

const asGlyph = (bitmap: Bitmap | null, rise = 0): Glyph | null =>
  bitmap && { width: bitmap.width, bitmap, rise };

/**
 * A letter in the rows and stems of Relief Sans. Its top and its tail are put
 * on whole rows, and it is as wide as it needs to be for no two of its strokes
 * to grow together. `capHeight` is how tall a capital is in the mask.
 */
export function fitLetter(mask: TextMask, capHeight: number): Glyph | null {
  const { ink, baseline } = mask;
  if (!ink) return null;
  const perTile = capHeight / FONT_METRICS.ascent;
  const above = Math.round((baseline - ink.top) / perTile);
  const below = Math.round((ink.bottom - baseline) / perTile - TAIL_ROUNDING);
  const top = Math.max(1 - Math.min(0, below), Math.min(FONT_METRICS.ascent, above));
  const bottom = Math.max(1 - top, Math.min(FONT_METRICS.descent, below));
  const tileHeight = (ink.bottom - ink.top) / (top + bottom);
  const rows = FONT_METRICS.glyphHeight;
  const gridTop = ink.top - (FONT_METRICS.ascent - top) * tileHeight;
  const inkWidth = ink.right - ink.left;
  const narrowest = Math.max(1, Math.round((inkWidth / perTile) * LETTER.stretch));
  const wanted = strokeRows(mask, { left: 0, top: gridTop, tileWidth: 1, tileHeight }, rows);

  function* candidates() {
    for (let wider = 0; wider <= LETTER.widest; wider++) {
      const tileWidth = inkWidth / (narrowest + wider);
      for (const shift of LETTER.shifts) {
        const grid = {
          left: ink!.left - (1 + shift) * tileWidth,
          top: gridTop,
          tileWidth,
          tileHeight,
        };
        const thin = tiled(mask, grid, narrowest + wider + 3, rows, LETTER.cover);
        const bitmap = widened(thin);
        yield { bitmap, cost: lostStrokes(bitmap, wanted) + wider * LETTER.wideCost };
      }
    }
  }
  return asGlyph(best(candidates()));
}

/**
 * A character of a square script, such as Chinese, in twelve rows. `box` is
 * the ink of a full one; every character keeps its place and size in it.
 */
export function fitSquare(mask: TextMask, box: TextMask): Glyph | null {
  if (!mask.ink || !box.ink) return null;
  const tile = (box.ink.bottom - box.ink.top) / TALL_ROWS;
  const columns = Math.ceil((mask.ink.right - mask.ink.left) / tile) + 2;
  const top = mask.baseline - (box.baseline - box.ink.top);
  const left = mask.ink.left - tile;

  const gridAt = (across: number, down: number): FittingGrid => ({
    left: left - across * tile,
    top: top - down * tile,
    tileWidth: tile,
    tileHeight: tile,
  });
  const wantedColumns = SHIFTS.map((across) => strokeColumns(mask, gridAt(across, 0), columns));

  function* candidates() {
    for (const down of SHIFTS) {
      const wantedRows = strokeRows(mask, gridAt(0, down), TALL_ROWS);
      for (const [i, across] of SHIFTS.entries()) {
        for (const cover of SQUARE_COVERS) {
          const bitmap = tiled(mask, gridAt(across, down), columns, TALL_ROWS, cover);
          yield { bitmap, cost: lostStrokes(bitmap, wantedRows, wantedColumns[i]) };
        }
      }
    }
  }
  return asGlyph(best(candidates()), TALL_RISE);
}

/** A glyph with room beside it, so that every character of its script takes a cell of the same width. */
export function inCell(glyph: Glyph, width: number, align: CellAlign): Glyph {
  if (glyph.width >= width) return glyph;
  const free = width - glyph.width;
  const left = { left: 0, center: Math.floor(free / 2), right: free }[align];
  const bitmap = new Bitmap(width, glyph.bitmap.height).blit(glyph.bitmap, left, 0);
  return { ...glyph, width, bitmap };
}

/**
 * A word of a script whose letters join or stack, as one piece in twelve
 * rows. `perRow` is how much of the mask one row takes.
 */
export function fitWord(
  mask: TextMask,
  perRow: number,
  { cover, stretch }: { readonly cover: number; readonly stretch: number },
): Glyph | null {
  const { ink, baseline } = mask;
  if (!ink) return null;
  const tileWidth = perRow / stretch;
  const columns = Math.ceil((ink.right - ink.left) / tileWidth) + 2;

  function* candidates() {
    for (const down of SHIFTS) {
      const top = baseline - (FONT_METRICS.ascent + TALL_RISE + down) * perRow;
      const rows = strokeRows(mask, { left: 0, top, tileWidth, tileHeight: perRow }, TALL_ROWS);
      for (const across of LETTER.shifts) {
        const grid = {
          left: ink!.left - (1 + across) * tileWidth,
          top,
          tileWidth,
          tileHeight: perRow,
        };
        const bitmap = tiled(mask, grid, columns, TALL_ROWS, cover);
        yield { bitmap, cost: lostStrokes(bitmap, rows) };
      }
    }
  }
  return asGlyph(best(candidates()), TALL_RISE);
}

/** An emoji in twelve rows: its outline, and the parts of it that are dark. */
export function fitEmoji(mask: TextMask): Glyph | null {
  const { ink } = mask;
  if (!ink) return null;
  const [width, height] = [ink.right - ink.left, ink.bottom - ink.top];
  const tile = Math.max(width, height) / TALL_ROWS;
  const columns = Math.ceil(width / tile);
  const top = ink.top - (TALL_ROWS * tile - height) / 2;
  const grid = { left: ink.left, top, tileWidth: tile, tileHeight: tile };
  const shape = tiled(mask, grid, columns, TALL_ROWS, 0.5);
  const mean = mask.lightness(ink.left, ink.top, ink.right, ink.bottom);
  const bitmap = new Bitmap(columns, TALL_ROWS);
  for (let y = 0; y < TALL_ROWS; y++) {
    for (let x = 0; x < columns; x++) {
      if (!shape.get(x, y)) continue;
      const isEdge =
        !shape.get(x - 1, y) ||
        !shape.get(x + 1, y) ||
        !shape.get(x, y - 1) ||
        !shape.get(x, y + 1);
      const [x0, y0] = [grid.left + x * tile, top + y * tile];
      const isDark = mask.lightness(x0, y0, x0 + tile, y0 + tile) < mean - EMOJI_DARKER;
      if (isEdge || isDark) bitmap.set(x, y);
    }
  }
  return asGlyph(trimmed(bitmap), TALL_RISE);
}
