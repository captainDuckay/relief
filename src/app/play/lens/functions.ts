import { Bitmap, PixelSize } from '../../../lib/relief';
import { clamp, layeredNoise, smoothNoise, tileHash } from '../functions';
import { DITHER_ORDER } from './constants';
import { Turn } from './models';
import { LightMap } from './types';

const DITHER_SIDE = 8;
const DITHER_STEPS = DITHER_SIDE ** 2;

/** Develops light into tiles: the brighter a spot, the more of its tiles are lit. */
export function develop(light: LightMap, { width, height }: PixelSize): Bitmap {
  const bitmap = new Bitmap(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const order = DITHER_ORDER[(y % DITHER_SIDE) * DITHER_SIDE + (x % DITHER_SIDE)];
      if (light[y * width + x] > (order + 0.5) / DITHER_STEPS) bitmap.data[y * width + x] = 1;
    }
  }
  return bitmap;
}

type Vector = readonly [number, number, number];

const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const SUN: Vector = [-0.62, -0.46, 0.635];
const NIGHT_SIDE = 0.03;
const STAR_SHARE = 0.003;

const LAND_ACROSS = 256;
const LAND_DOWN = 128;
const LAND_DETAIL = 5;
const LAND_SCALE = 1 / 26;
const SEA_LEVEL = 0.53;
const ICE_LATITUDE = 0.88;

/** How much light each spot of the planet gives back, laid out flat; its ends meet. */
function surveyPlanet(): LightMap {
  const noise = layeredNoise(smoothNoise(4), LAND_DETAIL);
  const land = new Float32Array(LAND_ACROSS * LAND_DOWN);
  for (let v = 0; v < LAND_DOWN; v++) {
    const latitude = (v / LAND_DOWN) * 2 - 1;
    for (let u = 0; u < LAND_ACROSS; u++) {
      const seam = clamp((u - LAND_ACROSS * 0.8) / (LAND_ACROSS * 0.2), 0, 1);
      const here = noise(u * LAND_SCALE, v * LAND_SCALE);
      const beyond = noise((u - LAND_ACROSS) * LAND_SCALE, v * LAND_SCALE);
      const height = here * (1 - seam) + beyond * seam;
      const ice = Math.abs(latitude) + (height - 0.5) * 0.4 > ICE_LATITUDE;
      land[v * LAND_ACROSS + u] = ice ? 1 : height > SEA_LEVEL ? 0.95 : 0.36;
    }
  }
  return land;
}

let survey: LightMap | undefined;

const RING_INNER = 1.35;
const RING_OUTER = 2.05;
const RING_GAP: readonly [number, number] = [1.68, 1.75];

function starlight(light: LightMap, width: number): void {
  for (let i = 0; i < light.length; i++) {
    if (tileHash(i % width, Math.floor(i / width), 3) < STAR_SHARE) light[i] = 1;
  }
}

/** A small planet with a ring, lit from the upper left. */
export function planetLight({ width, height }: PixelSize, { around, over }: Turn): LightMap {
  survey ??= surveyPlanet();
  const light = new Float32Array(width * height);
  starlight(light, width);
  const radius = Math.min(height * 0.31, width / (2 * RING_OUTER + 0.3));
  const [sin, cos] = [Math.sin(over), Math.cos(over)];
  for (let row = 0; row < height; row++) {
    const y = (row + 0.5 - height / 2) / radius;
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5 - width / 2) / radius;
      const i = row * width + column;
      const inside = 1 - x * x - y * y;
      const front = inside > 0 ? Math.sqrt(inside) : -Infinity;
      const depth = (y * cos) / (Math.abs(sin) < 0.02 ? 0.02 : sin);
      const reach = Math.hypot(x, y, depth);
      const onRing =
        reach > RING_INNER && reach < RING_OUTER && !(reach > RING_GAP[0] && reach < RING_GAP[1]);
      if (onRing && depth > front) {
        const towardsSun = dot([x, y, depth], SUN);
        const shaded = towardsSun < 0 && reach * reach - towardsSun * towardsSun < 1;
        light[i] = shaded ? 0 : 0.5 + 0.3 * Math.sin(reach * 24);
        continue;
      }
      if (inside <= 0) continue;
      const north = y * cos - front * sin;
      const facing = y * sin + front * cos;
      const longitude = Math.atan2(x, facing) / (2 * Math.PI) + around / (2 * Math.PI);
      const u = Math.floor((longitude - Math.floor(longitude)) * LAND_ACROSS) % LAND_ACROSS;
      const v = clamp(Math.floor(((north + 1) / 2) * LAND_DOWN), 0, LAND_DOWN - 1);
      const sun = Math.max(0, dot([x, y, front], SUN));
      light[i] = NIGHT_SIDE + survey[v * LAND_ACROSS + u] * sun ** 0.8;
    }
  }
  return light;
}

const TUBE = 0.42;
const TORUS_REACH = 1 + TUBE;
const MARCH_STEPS = 28;
const CLOSE_ENOUGH = 0.012;
const STRIPES = 14;

/** A striped donut tumbling in the light, found by walking a ray to its surface. */
export function donutLight({ width, height }: PixelSize, { around, over }: Turn): LightMap {
  const light = new Float32Array(width * height);
  const radius = Math.min(width, height) / (2 * TORUS_REACH + 0.35);
  const [sa, ca, so, co] = [Math.sin(around), Math.cos(around), Math.sin(over), Math.cos(over)];
  const turned = (x: number, y: number, z: number): Vector => {
    const [y1, z1] = [y * co - z * so, y * so + z * co];
    return [x * ca + z1 * sa, y1, z1 * ca - x * sa];
  };
  const sun = turned(...SUN);
  const ahead = turned(0, 0, -1);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5 - width / 2) / radius;
      const y = (row + 0.5 - height / 2) / radius;
      if (x * x + y * y > TORUS_REACH * TORUS_REACH) continue;
      let [px, py, pz] = turned(x, y, TORUS_REACH);
      for (let step = 0; step < MARCH_STEPS; step++) {
        const across = Math.hypot(px, py);
        const distance = Math.hypot(across - 1, pz) - TUBE;
        if (distance < CLOSE_ENOUGH) {
          const normal: Vector = [
            (px * (across - 1)) / across / TUBE,
            (py * (across - 1)) / across / TUBE,
            pz / TUBE,
          ];
          const stripe = Math.sin(Math.atan2(py, px) * STRIPES) > 0 ? 1 : 0.5;
          light[row * width + column] = 0.05 + stripe * Math.max(0, dot(normal, sun)) ** 0.8;
          break;
        }
        px += ahead[0] * distance;
        py += ahead[1] * distance;
        pz += ahead[2] * distance;
      }
    }
  }
  return light;
}

const DARK_SHARE = 0.04;
const BRIGHT_SHARE = 0.96;
const LIGHT_BINS = 256;

/** Light from camera pixels, stretched so the darkest and brightest spots use the whole range. */
export function cameraLight(rgba: Uint8ClampedArray): LightMap {
  const light = new Float32Array(rgba.length / 4);
  const bins = new Uint32Array(LIGHT_BINS);
  for (let i = 0; i < light.length; i++) {
    const level = rgba[i * 4] * 0.299 + rgba[i * 4 + 1] * 0.587 + rgba[i * 4 + 2] * 0.114;
    light[i] = level;
    bins[Math.min(LIGHT_BINS - 1, Math.floor(level))]++;
  }
  const levelAt = (share: number): number => {
    let seen = 0;
    return bins.findIndex((count) => (seen += count) >= share * light.length);
  };
  const dark = levelAt(DARK_SHARE);
  const range = Math.max(1, levelAt(BRIGHT_SHARE) - dark);
  return light.map((level) => clamp((level - dark) / range, 0, 1));
}

/** The part of a camera's picture that fills the stage without stretching it. */
export function coverCrop(source: PixelSize, stage: PixelSize) {
  const scale = Math.min(source.width / stage.width, source.height / stage.height);
  const width = stage.width * scale;
  const height = stage.height * scale;
  return { x: (source.width - width) / 2, y: (source.height - height) / 2, width, height };
}
