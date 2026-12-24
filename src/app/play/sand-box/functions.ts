import { Bitmap, PixelPoint, PixelSize } from '../../../lib/relief';
import { copyBitmap, largestWord } from '../functions';
import { Random } from '../types';
import { SAND, STONE } from './constants';
import { Gravity, SandScene } from './types';

const POUR_RADIUS = 4;
const POUR_SHARE = 0.3;
const TAP_WIDTH = 3;
const TAP_SWING = 0.36;
const TAP_TURN_TICKS = 34;
const GLASS_WALL = 2;
const GLASS_MARGIN = 5;
const GLASS_ASPECT = 0.36;
const GLASS_FILL = 0.3;

function wordScene(word: string, stage: PixelSize): Bitmap {
  const scene = new Bitmap(stage.width, stage.height);
  const letters = largestWord(word, stage.width * 0.8, stage.height * 0.45);
  const left = Math.floor((stage.width - letters.width) / 2);
  return scene.blit(letters, left, Math.floor(stage.height * 0.36));
}

/**
 * Half the room between the walls of the glass in a row. The walls are never
 * flatter than sand slides, one tile across for each tile down, or some would stay behind.
 */
function glassHalf(row: number, height: number, widest: number): number {
  const fromNeck = Math.abs(row - (height - 1) / 2);
  const bulge = Math.min(1, (fromNeck / height) * 3) ** 0.75;
  return Math.floor(Math.min(widest * bulge, fromNeck));
}

function hourglassScene(stage: PixelSize): Bitmap {
  const scene = new Bitmap(stage.width, stage.height);
  const centre = Math.floor(stage.width / 2) + 0.5;
  const top = GLASS_MARGIN;
  const height = stage.height - 2 * GLASS_MARGIN;
  const widest = Math.min(stage.height * GLASS_ASPECT, stage.width / 2 - GLASS_MARGIN);
  for (let row = 0; row < height; row++) {
    const y = top + row;
    if (row < GLASS_WALL || row >= height - GLASS_WALL) {
      scene.hline(Math.round(centre - widest) - 6, y, Math.round(widest) * 2 + 12);
      continue;
    }
    const inner = glassHalf(row, height, widest);
    const above = glassHalf(row - 1, height, widest);
    const below = glassHalf(row + 1, height, widest);
    const wall = Math.max(GLASS_WALL, Math.abs(inner - above), Math.abs(inner - below)) + 1;
    const middle = Math.floor(centre);
    scene.hline(middle - inner - wall, y, wall).hline(middle + inner + 1, y, wall);
    const filled = row > height * (0.5 - GLASS_FILL) && row < height / 2 - 2;
    if (filled) scene.hline(middle - inner, y, inner * 2 + 1, SAND);
  }
  return scene;
}

export const sceneOf = (scene: SandScene, word: string, stage: PixelSize): Bitmap =>
  scene === 'word' ? wordScene(word, stage) : hourglassScene(stage);

/** One step of falling: each grain drops a tile, or slips sideways off the one below it. */
export function fall(world: Bitmap, gravity: Gravity, random: Random): Bitmap {
  const next = copyBitmap(world);
  const { width, height, data } = next;
  for (let step = 1; step < height; step++) {
    const y = gravity === 1 ? height - 1 - step : step;
    const row = y * width;
    const under = (y + gravity) * width;
    const fromLeft = random() < 0.5;
    for (let i = 0; i < width; i++) {
      const x = fromLeft ? i : width - 1 - i;
      if (data[row + x] !== SAND) continue;
      if (!data[under + x]) {
        data[row + x] = 0;
        data[under + x] = SAND;
        continue;
      }
      const first = random() < 0.5 ? -1 : 1;
      for (const side of [first, -first]) {
        const to = x + side;
        if (to < 0 || to >= width || data[row + to] || data[under + to]) continue;
        data[row + x] = 0;
        data[under + to] = SAND;
        break;
      }
    }
  }
  return next;
}

/** Turns a share of the stone into sand. */
export function crumble(world: Bitmap, share: number, random: Random): Bitmap {
  const next = copyBitmap(world);
  next.data.forEach((cell, i) => {
    if (cell === STONE && random() < share) next.data[i] = SAND;
  });
  return next;
}

export const hasStone = (world: Bitmap): boolean => world.data.includes(STONE);

function sprinkle(world: Bitmap, x: number, y: number): void {
  if (!world.get(x, y)) world.set(x, y, SAND);
}

/** Sand from a pointer, around every tile it passed. */
export function pour(world: Bitmap, path: readonly PixelPoint[], random: Random): Bitmap {
  const next = copyBitmap(world);
  for (const point of path) {
    for (let dy = -POUR_RADIUS; dy <= POUR_RADIUS; dy++) {
      for (let dx = -POUR_RADIUS; dx <= POUR_RADIUS; dx++) {
        if (dx * dx + dy * dy > POUR_RADIUS ** 2 || random() > POUR_SHARE) continue;
        sprinkle(next, point.x + dx, point.y + dy);
      }
    }
  }
  return next;
}

/** Sand from a tap that swings to and fro over the side sand falls from. */
export function runTap(world: Bitmap, tick: number, gravity: Gravity): Bitmap {
  const next = copyBitmap(world);
  const swing = Math.sin(tick / TAP_TURN_TICKS) * TAP_SWING * world.width;
  const x = Math.round(world.width / 2 + swing);
  const y = gravity === 1 ? 0 : world.height - 1;
  for (let i = 0; i < TAP_WIDTH; i++) sprinkle(next, x + i, y);
  return next;
}

export const grainCount = (world: Bitmap): number =>
  world.data.reduce((count, cell) => count + (cell === SAND ? 1 : 0), 0);
