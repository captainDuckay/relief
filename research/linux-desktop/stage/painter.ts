/* oxlint-disable */
/**
 * Takes the place of `src/lib/relief/core/painter.ts`, the one file in Relief
 * that knows about Canvas. It hands the bitmap to the compositor as it is.
 */
import { quietInk } from '../../../src/lib/relief/core/functions.ts';
import type {
  CanvasLayout,
  PaintStyle,
  RevealState,
  TileColors,
  TileGeometry,
} from '../../../src/lib/relief/core/models.ts';
import type { Bitmap } from '../../../src/lib/relief/core/raster.ts';
import { StageElement, dirty } from './dom.ts';

export type DirtyPaintOutcome = 'painted' | 'noop' | 'full';

const DEFAULT_PITCH_PX = 3;
const DEFAULT_QUIET_SHARE = 0.8;

interface Style {
  getPropertyValue(name: string): string;
}
declare const getComputedStyle: (el: unknown) => Style;

const positive = (v: string, fallback: number) =>
  Number.parseFloat(v) > 0 ? Number.parseFloat(v) : fallback;

function colorsOf(style: Style): TileColors {
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const ink = read('--rl-ink-tone', '#bcbcbc');
  const highlight = read('--rl-ink-highlight', '#d2d2d2');
  const lowlight = read('--rl-ink-lowlight', '#ababab');
  const share = Number.parseFloat(read('--rl-ink-quiet', String(DEFAULT_QUIET_SHARE)));
  const blend = read('--rl-ink-blend', 'multiply');
  return {
    ink,
    highlight,
    lowlight,
    quiet: quietInk(ink, share, blend),
    quietHighlight: quietInk(highlight, share, blend),
    quietLowlight: quietInk(lowlight, share, blend),
    shadow: read('--rl-shadow-color', 'rgba(16, 0, 40, 0.42)'),
    cast: Number.parseFloat(read('--rl-cast-strength', '0.5')),
  };
}

export const readPitch = (el: unknown, fallback = DEFAULT_PITCH_PX): number =>
  positive(getComputedStyle(el).getPropertyValue('--rl-pitch'), fallback);
export const readSupersample = (el: unknown): number =>
  positive(getComputedStyle(el).getPropertyValue('--rl-supersample'), 1);
export const readTileColors = (el: unknown): TileColors => colorsOf(getComputedStyle(el));
export function readPaintStyle(el: unknown, fallback = DEFAULT_PITCH_PX): PaintStyle {
  return {
    pitch: readPitch(el, fallback),
    supersample: readSupersample(el),
    colors: colorsOf(getComputedStyle(el)),
  };
}

function hand(
  canvas: unknown,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  reveal: RevealState,
  settled: boolean,
): void {
  const host = (canvas as StageElement).parentElement;
  if (!host) return;
  host.tiles = {
    bitmap,
    geo,
    colors,
    progress: reveal.direction === 'none' ? 1 : reveal.progress,
    direction: reveal.direction,
    settled,
  };
  dirty.paint = true;
}

export function paintStripLayout(
  inks: readonly unknown[],
  _shadows: readonly unknown[],
  _layout: CanvasLayout,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  reveal: RevealState,
  settled: boolean,
): void {
  hand(inks[0], bitmap, geo, colors, reveal, settled);
}

export function paintStripLayoutDirty(
  inks: readonly unknown[],
  _shadows: readonly unknown[],
  _layout: CanvasLayout,
  previous: Bitmap,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
): DirtyPaintOutcome {
  if (previous.width !== bitmap.width || previous.height !== bitmap.height) return 'full';
  hand(inks[0], bitmap, geo, colors, { progress: 1, direction: 'none' }, true);
  return 'painted';
}

export const canvasStrips = (): never => {
  throw new Error('no canvases here');
};
export const paintTiles = canvasStrips;
export const paintTilesDirty = canvasStrips;
