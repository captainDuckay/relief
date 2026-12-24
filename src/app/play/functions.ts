import { Bitmap, PixelPoint, textBitmap } from '../../lib/relief';
import { StageLayer, StageStroke } from './models';
import { Noise, Random } from './types';

const UINT32_RANGE = 4294967296;

/** The same numbers for the same seed (mulberry32), so a toy can be tested and shown again. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE;
  };
}

/** A fixed number in [0, 1) for a tile. */
export function tileHash(x: number, y: number, seed = 0): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / UINT32_RANGE;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export function smoothNoise(seed: number): Noise {
  return (x, y) => {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const across = smooth(x - left);
    const down = smooth(y - top);
    return mix(
      mix(tileHash(left, top, seed), tileHash(left + 1, top, seed), across),
      mix(tileHash(left, top + 1, seed), tileHash(left + 1, top + 1, seed), across),
      down,
    );
  };
}

/** Noise with detail at several sizes, still from 0 to 1. */
export function layeredNoise(noise: Noise, octaves: number): Noise {
  return (x, y) => {
    let sum = 0;
    let total = 0;
    for (let octave = 0; octave < octaves; octave++) {
      const share = 0.5 ** octave;
      sum += noise(x * 2 ** octave, y * 2 ** octave) * share;
      total += share;
    }
    return sum / total;
  };
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function copyBitmap(source: Bitmap): Bitmap {
  const copy = new Bitmap(source.width, source.height);
  copy.data.set(source.data);
  return copy;
}

/** A word in the largest fat bits that fit the box and the number of tiles there are. */
export function largestWord(
  word: string,
  maxWidth: number,
  maxHeight: number,
  maxTiles = Infinity,
): Bitmap {
  const letters = textBitmap(word.trim());
  const factor = Math.min(
    maxWidth / Math.max(1, letters.width),
    maxHeight / Math.max(1, letters.height),
    Math.sqrt(maxTiles / Math.max(1, letters.litCount())),
  );
  return letters.scale(Math.max(1, Math.floor(factor)));
}

export const singleLayer = (bitmap: Bitmap, elevation = 1): readonly StageLayer[] => [
  { bitmap, elevation, offset: { x: 0, y: 0 } },
];

/** Every tile a stroke passes over. */
export function tilesAlong({ from, to }: StageStroke): PixelPoint[] {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))));
  return Array.from({ length: steps + 1 }, (_, i) => ({
    x: Math.floor(mix(from.x, to.x, i / steps)),
    y: Math.floor(mix(from.y, to.y, i / steps)),
  }));
}

const PHONE_WIDTH_PX = 480;

/** Phones get tiles half the size, so a stage still holds a whole picture. */
export const pitchOnScreen = (pitch: number, screenWidth: number): number =>
  screenWidth <= PHONE_WIDTH_PX ? pitch / 2 : pitch;

/** Toys start still for people who have asked for less motion. */
export const startsInMotion = (): boolean =>
  typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
