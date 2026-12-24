import { Bitmap, PixelPoint, PixelSize, textBitmap } from '../../../lib/relief';
import { largestWord } from '../functions';
import { Brick } from './models';
import { cat, house, rocket, whale } from './pictures';
import { PictureName } from './types';

const FLOOR_MARGIN = 3;
const PILE_ROWS = 14;
const LONGEST_WAIT = 16;
const BRICKS_PER_WAITING_TICK = 12;
const TILES_PER_TICK = 3;
const CLOCK_CELL = 8;

/** The time in letters that keep their places, so a new second moves only what changed. */
function clockFace(time: Date): Bitmap {
  const digits = time.toTimeString().slice(0, 8);
  const face = new Bitmap(digits.length * CLOCK_CELL, textBitmap(digits).height);
  digits.split('').forEach((digit, i) => {
    const drawn = textBitmap(digit);
    face.blit(drawn, i * CLOCK_CELL + Math.floor((CLOCK_CELL - drawn.width) / 2), 0);
  });
  return face;
}

function largestClock(time: Date, width: number, bricks: number): Bitmap {
  const face = clockFace(time);
  const factor = Math.min(width / face.width, Math.sqrt(bricks / (face.width * face.height)) * 1.4);
  return face.scale(Math.floor(factor));
}

export function pictureOf(
  name: PictureName,
  word: string,
  time: Date,
  stage: PixelSize,
  bricks: number,
): Bitmap {
  const room = stage.width - 2 * FLOOR_MARGIN;
  switch (name) {
    case 'rocket':
      return rocket();
    case 'whale':
      return whale();
    case 'house':
      return house();
    case 'cat':
      return cat();
    case 'clock':
      return largestClock(time, room, bricks);
    case 'word':
      return largestWord(word, room, stage.height / 2, bricks);
  }
}

/** Where a picture's bricks go, in the middle of the stage above the floor. */
export function pictureTargets(picture: Bitmap, stage: PixelSize): PixelPoint[] {
  const left = Math.floor((stage.width - picture.width) / 2);
  const top = Math.max(0, Math.floor((stage.height - PILE_ROWS - picture.height) / 2));
  const targets: PixelPoint[] = [];
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (picture.get(x, y)) targets.push({ x: left + x, y: top + y });
    }
  }
  return targets;
}

/** A heap of spare bricks on the floor, one narrower on each side with every row. */
export function pileTargets(count: number, stage: PixelSize): PixelPoint[] {
  const widest = stage.width - 2 * FLOOR_MARGIN;
  const base = Math.min(widest, Math.ceil(count / PILE_ROWS) + PILE_ROWS);
  const targets: PixelPoint[] = [];
  for (let row = 0; targets.length < count; row++) {
    const width = Math.max(1, base - 2 * row);
    const left = Math.floor((stage.width - width) / 2);
    for (let x = 0; x < width && targets.length < count; x++) {
      targets.push({ x: left + x, y: stage.height - FLOOR_MARGIN - row });
    }
  }
  return targets;
}

export function targetsFor(picture: Bitmap, count: number, stage: PixelSize): PixelPoint[] {
  const built = pictureTargets(picture, stage).slice(0, count);
  return [...built, ...pileTargets(count - built.length, stage)];
}

export const bricksAt = (targets: readonly PixelPoint[]): Brick[] =>
  targets.map(({ x, y }) => ({ x, y, toX: x, toY: y, wait: 0 }));

const byColumn = (a: PixelPoint, b: PixelPoint): number => a.x - b.x || a.y - b.y;

/**
 * Gives every brick a new place. One that already lies where a brick is needed
 * stays; the others are paired off from left to right, so their paths hardly cross.
 */
export function sendTo(bricks: readonly Brick[], targets: readonly PixelPoint[]): Brick[] {
  const keyOf = ({ x, y }: PixelPoint) => `${x},${y}`;
  const open = new Map(targets.map((target) => [keyOf(target), target]));
  const staying: Brick[] = [];
  const leaving: Brick[] = [];
  for (const brick of bricks) {
    if (open.delete(keyOf(brick))) {
      staying.push({ ...brick, toX: brick.x, toY: brick.y, wait: 0 });
    } else leaving.push(brick);
  }
  const places = [...open.values()].sort(byColumn);
  const longestWait = Math.min(LONGEST_WAIT, leaving.length / BRICKS_PER_WAITING_TICK);
  const sent = leaving.sort(byColumn).map((brick, i) => ({
    ...brick,
    toX: places[i].x,
    toY: places[i].y,
    wait: Math.floor((i / leaving.length) * longestWait),
  }));
  return [...staying, ...sent];
}

const towards = (from: number, to: number, most: number): number =>
  from + Math.max(-most, Math.min(most, to - from));

function movedBrick(brick: Brick): Brick {
  if (brick.wait > 0) return { ...brick, wait: brick.wait - 1 };
  const { x, y, toX, toY } = brick;
  if (x === toX && y === toY) return brick;
  return Math.abs(toX - x) > Math.abs(toY - y)
    ? { ...brick, x: towards(x, toX, TILES_PER_TICK) }
    : { ...brick, y: towards(y, toY, TILES_PER_TICK) };
}

export const moveBricks = (bricks: readonly Brick[]): Brick[] => bricks.map(movedBrick);

export const allPlaced = (bricks: readonly Brick[]): boolean =>
  bricks.every(({ x, y, toX, toY }) => x === toX && y === toY);

export function drawBricks(bricks: readonly Brick[], stage: PixelSize): Bitmap {
  const bitmap = new Bitmap(stage.width, stage.height);
  for (const { x, y } of bricks) bitmap.set(x, y);
  return bitmap;
}
