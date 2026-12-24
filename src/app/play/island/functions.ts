import { Bitmap, PixelPoint, PixelSize } from '../../../lib/relief';
import { clamp, layeredNoise, smoothNoise, tileHash } from '../functions';
import { StageLayer } from '../models';
import { LEVELS, LEVEL_ELEVATION } from './constants';
import { Terrain } from './models';

const NOISE_SCALE = 34;
const OCTAVES = 5;
const SCULPT_RADIUS = 13;
const LAND_ROUGHNESS = 1.7;
const LAND_LIFT = 0.74;
const EDGE_FALL = 0.72;
/** How far each sheet moves for every sheet below it when the view leans all the way. */
const LEAN_TILES = 1.6;
const GLINT_LENGTH = 9;
const GLINT_SHARE = 0.05;
const GLINT_ROWS = 4;

/** An island made of noise, sinking towards the edges of the stage. */
export function newIsland({ width, height }: PixelSize, seed: number): Terrain {
  const noise = layeredNoise(smoothNoise(seed), OCTAVES);
  const heights = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fromMiddle = Math.hypot((x / width) * 2 - 1, (y / height) * 2 - 1);
      const rough = (noise(x / NOISE_SCALE, y / NOISE_SCALE) - 0.5) * LAND_ROUGHNESS;
      const land = LAND_LIFT + rough - EDGE_FALL * fromMiddle;
      heights[y * width + x] = clamp(land, 0, 1);
    }
  }
  return { width, height, heights };
}

/** Pushes land up, or down for a negative amount, most of all in the middle of the brush. */
export function sculpt(terrain: Terrain, at: PixelPoint, amount: number): Terrain {
  const { width, height } = terrain;
  const heights = terrain.heights.slice();
  const reach = SCULPT_RADIUS * 2;
  for (let y = Math.max(0, at.y - reach); y < Math.min(height, at.y + reach); y++) {
    for (let x = Math.max(0, at.x - reach); x < Math.min(width, at.x + reach); x++) {
      const distance = Math.hypot(x - at.x, y - at.y) / SCULPT_RADIUS;
      const i = y * width + x;
      heights[i] = clamp(heights[i] + amount * Math.exp(-distance * distance), 0, 1);
    }
  }
  return { width, height, heights };
}

/** One sheet of tiles: everywhere the land is at least this high. */
export function sheetAt({ width, height, heights }: Terrain, level: number): Bitmap {
  const sheet = new Bitmap(width, height);
  heights.forEach((land, i) => (sheet.data[i] = land >= level ? 1 : 0));
  return sheet;
}

/** Light on the open sea, drifting a tile at a time. */
export function seaGlints(
  { width, height, heights }: Terrain,
  shore: number,
  tick: number,
): Bitmap {
  const sea = new Bitmap(width, height);
  for (let y = 0; y < height; y += GLINT_ROWS) {
    for (let x = 0; x < width; x++) {
      const drifted = x + Math.floor(tick / 6) * (y % (2 * GLINT_ROWS) ? 1 : -1);
      const glints = tileHash(Math.floor(drifted / GLINT_LENGTH), y) < GLINT_SHARE;
      if (glints && heights[y * width + x] < shore) sea.set(x, y);
    }
  }
  return sea;
}

/** Where a sheet lies when the view leans: the higher it is, the further it moves. */
export const sheetOffset = (sheet: number, lean: PixelPoint): PixelPoint => ({
  x: Math.round(sheet * lean.x * LEAN_TILES),
  y: Math.round(sheet * (lean.y * LEAN_TILES - 0.5)),
});

export const levelsAbove = (sea: number): readonly number[] => LEVELS.map((level) => level + sea);

export function stackSheets(
  sea: Bitmap,
  sheets: readonly Bitmap[],
  lean: PixelPoint,
): readonly StageLayer[] {
  return [
    { bitmap: sea, elevation: 0.5, offset: { x: 0, y: 0 } },
    ...sheets.map((bitmap, i) => ({
      bitmap,
      elevation: LEVEL_ELEVATION,
      offset: sheetOffset(i, lean),
    })),
  ];
}
