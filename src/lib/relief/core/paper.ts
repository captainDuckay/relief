import type { Bitmap } from './raster';

interface TileRow {
  readonly y: number;
  /** The first covered tile, and the one after the last. */
  readonly start: number;
  readonly end: number;
}

/**
 * How far a clip reaches past the edges of its box, in tiles. The box already
 * ends there on a whole device pixel; a clip along it would blur that edge
 * wherever the box starts between two pixels.
 */
const BLEED = 0.25;

const tiles = (count: number): string => `calc(var(--rl-u) * ${count})`;

/** A bitmap's rows from the outermost lit tile on the left to the one on the right, without blank rows. */
function outlineRows({ data, width, height }: Bitmap): TileRow[] {
  const rows: TileRow[] = [];
  for (let y = 0; y < height; y++) {
    let start = y * width;
    let end = start + width;
    while (start < end && !data[start]) start++;
    while (end > start && !data[end - 1]) end--;
    if (start < end) rows.push({ y, start: start - y * width, end: end - y * width });
  }
  return rows;
}

/**
 * A `clip-path` that cuts paper to the tiles inside an outline, stepping where
 * the outline steps. It is counted in `--rl-u`, so it follows the tiles at any
 * pitch and device pixel ratio. Null, for the whole box, until there is one.
 *
 * Put it on an `.rl-paper` element behind the tiles, never on what holds them:
 * a clip-path cuts off shadows and focus rings, and isolates tiles from their plane.
 */
export function paperClip(outline: Bitmap | null): string | null {
  const rows = outline ? outlineRows(outline) : [];
  if (!outline || !rows.length) return null;
  const bleed = (at: number, size: number): number =>
    at === 0 ? -BLEED : at === size ? size + BLEED : at;
  const cornerAt = (x: number, y: number): string =>
    `${tiles(bleed(x, outline.width))} ${tiles(bleed(y, outline.height))}`;
  const right: string[] = [];
  const left: string[] = [];
  rows.forEach(({ y, start, end }, i) => {
    const above = rows[i - 1];
    if (above?.start === start && above.end === end) return;
    if (above) {
      right.push(cornerAt(above.end, y));
      left.push(cornerAt(above.start, y));
    }
    right.push(cornerAt(end, y));
    left.push(cornerAt(start, y));
  });
  const last = rows[rows.length - 1];
  right.push(cornerAt(last.end, last.y + 1));
  left.push(cornerAt(last.start, last.y + 1));
  return `polygon(${[...right, ...left.reverse()].join(', ')})`;
}
