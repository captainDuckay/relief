import { Bitmap, PATTERNS, PixelPoint, PixelSize } from '../../../lib/relief';
import { largestWord, tileHash } from '../functions';
import { Random } from '../types';
import {
  CLIMBING,
  FLOATING,
  HEADS,
  SITTING,
  SLEEPING,
  SNORE,
  UMBRELLA,
  WALKING,
  WAVING,
} from './constants';
import { Resident, Surroundings } from './models';
import { Heading, Mood } from './types';

const GROUND_ROWS = 5;
/** How far ahead of their middle someone meets a wall. */
const REACH = 3;
const HIGHEST_STEP = 2;
const DEEPEST_STEP = 3;
const EDGE_MARGIN = 5;
const VISITOR_REACH = 26;

const CLIMB_CHANCE = 0.55;
const LEAP_CHANCE = 0.3;
const SIT_CHANCE = 0.006;
const TURN_CHANCE = 0.004;
const WAVE_CHANCE = 0.25;
const NOD_OFF_CHANCE = 0.04;
const WAKE_CHANCE = 0.06;
const SIT_TICKS = 60;
const WAVE_TICKS = 14;

/** A word standing on the ground, for people to live on. */
export function townGround(word: string, stage: PixelSize): Bitmap {
  const ground = new Bitmap(stage.width, stage.height);
  const top = stage.height - GROUND_ROWS;
  ground.fillRect(0, top, stage.width, GROUND_ROWS);
  const letters = largestWord(word, stage.width * 0.86, stage.height * 0.6);
  const lowest = letters.data.lastIndexOf(1);
  const rows = lowest < 0 ? 0 : Math.floor(lowest / letters.width) + 1;
  return ground.blit(letters, Math.floor((stage.width - letters.width) / 2), top - rows);
}

const solid = (ground: Bitmap, x: number, y: number): boolean =>
  y >= ground.height || ground.get(x, y) !== 0;

/** Empty tiles below a pair of feet. */
function dropBelow(ground: Bitmap, x: number, y: number): number {
  let drop = 0;
  while (!solid(ground, x, y + drop + 1)) drop++;
  return drop;
}

/** Tiles from a pair of feet up to the top of what stands in the way. */
function riseAt(ground: Bitmap, x: number, y: number): number {
  let rise = 0;
  while (y - rise >= 0 && ground.get(x, y - rise)) rise++;
  return rise;
}

const near = (resident: Resident, visitor: PixelPoint | null): boolean =>
  visitor !== null && Math.hypot(visitor.x - resident.x, visitor.y - resident.y) < VISITOR_REACH;

const turned = (resident: Resident): Resident => ({
  ...resident,
  heading: -resident.heading as Heading,
});

const inMood = (resident: Resident, mood: Mood, rest = 0): Resident => ({
  ...resident,
  mood,
  rest,
});

function climb(resident: Resident, ground: Bitmap): Resident {
  const { x, y, heading } = resident;
  if (!ground.get(x + REACH * heading, y)) {
    return inMood({ ...resident, x: x + REACH * heading }, 'walk');
  }
  const blocked = y <= 1 || ground.get(x, y - 1) !== 0;
  return blocked ? inMood(turned(resident), 'float') : { ...resident, y: y - 1 };
}

function walk(resident: Resident, ground: Bitmap, random: Random): Resident {
  const { x, y, heading } = resident;
  const ahead = x + REACH * heading;
  if (ahead < EDGE_MARGIN || ahead >= ground.width - EDGE_MARGIN) return turned(resident);
  const rise = riseAt(ground, ahead, y);
  if (rise > HIGHEST_STEP) {
    return random() < CLIMB_CHANCE ? inMood(resident, 'climb') : turned(resident);
  }
  if (rise > 0) return { ...resident, x: ahead, y: y - rise };
  const next = { ...resident, x: x + heading };
  const drop = dropBelow(ground, next.x, y);
  if (drop <= DEEPEST_STEP) return { ...next, y: y + drop };
  return random() < LEAP_CHANCE ? inMood({ ...resident, x: ahead }, 'float') : turned(resident);
}

function atNight(resident: Resident, random: Random): Resident {
  if (resident.mood === 'sleep') return resident;
  return random() < NOD_OFF_CHANCE ? inMood(resident, 'sleep') : resident;
}

/** What someone does next: it depends on the tiles around them and nothing else. */
export function live(
  resident: Resident,
  { ground, night, visitor }: Surroundings,
  random: Random,
): Resident {
  const { x, y, mood, rest } = resident;
  if (ground.get(x, y)) return inMood({ ...resident, y: Math.max(0, y - 2) }, 'float');
  if (mood === 'climb') return climb(resident, ground);
  if (dropBelow(ground, x, y) > 0) return inMood({ ...resident, y: y + 1 }, 'float');
  if (mood === 'float') return inMood(resident, 'walk');
  if (night) {
    const tired = atNight(resident, random);
    if (tired.mood === 'sleep') return tired;
  } else if (mood === 'sleep') {
    return random() < WAKE_CHANCE ? inMood(resident, 'walk') : resident;
  }
  if (rest > 0) return { ...resident, rest: rest - 1 };
  if (near(resident, visitor) && random() < WAVE_CHANCE) {
    return inMood(resident, 'wave', WAVE_TICKS);
  }
  if (random() < SIT_CHANCE) return inMood(resident, 'sit', SIT_TICKS);
  if (random() < TURN_CHANCE) return turned(inMood(resident, 'walk'));
  return walk(inMood(resident, 'walk'), ground, random);
}

export const arrival = (id: number, x: number, y: number, random: Random): Resident => ({
  id,
  x: Math.floor(x),
  y: Math.floor(y),
  mood: 'float',
  heading: random() < 0.5 ? 1 : -1,
  rest: 0,
});

/** Someone set down on whatever is under a column. */
export function settled(resident: Resident, ground: Bitmap): Resident {
  const y = resident.y + dropBelow(ground, resident.x, resident.y);
  return inMood({ ...resident, y }, 'walk');
}

function standing(resident: Resident, tick: number): Bitmap {
  const step = Math.floor((tick + resident.id) / 2) % 2;
  const body = {
    walk: WALKING[step],
    climb: CLIMBING[step],
    wave: WAVING[step],
    float: FLOATING,
    sit: SITTING,
    sleep: SLEEPING,
  }[resident.mood];
  const head = HEADS[resident.id % HEADS.length];
  const height = resident.mood === 'wave' ? body.height : head.height + body.height;
  return new Bitmap(body.width, height).blit(head, 0, 0).blit(body, 0, height - body.height);
}

/** Stamps a shape with a tile of plane around it, but not under its feet, so it never melts into a wall. */
function stamp(b: Bitmap, shape: Bitmap, x: number, y: number): void {
  const halo = shape.dilate(1).fillRect(0, shape.height + 1, shape.width + 2, 1, 0);
  b.blit(halo, x - 1, y - 1, 'clear');
  b.blit(shape, x, y);
}

const SLEEP_BREATH_TICKS = 24;

function drawResident(b: Bitmap, resident: Resident, tick: number): void {
  const { x, y, mood, id } = resident;
  if (mood === 'sleep') {
    b.blit(SLEEPING, x - 4, y - 2);
    const breath = Math.floor((tick + id * 5) / (SLEEP_BREATH_TICKS / 3)) % 3;
    if (breath > 0) b.blit(SNORE, x - 4 + breath * 2, y - 5 - breath * 3);
    return;
  }
  const shape = standing(resident, tick);
  if (mood === 'float') stamp(b, UMBRELLA, x - 4, y - shape.height - UMBRELLA.height + 3);
  stamp(b, shape, x - 2, y - shape.height + 1);
}

const STAR_SHARE = 0.004;
const CLOUDS = [
  { share: 0.1, row: 0.2, speed: 0.1, side: 15 },
  { share: 0.55, row: 0.1, speed: 0.06, side: 21 },
] as const;

function drawCloud(b: Bitmap, x: number, y: number, side: number): void {
  const puffs = new Bitmap(side * 2, side)
    .disc(side * 0.5, side * 0.68, side * 0.3)
    .disc(side, side * 0.5, side * 0.45)
    .disc(side * 1.5, side * 0.64, side * 0.34);
  puffs.fillRect(0, Math.floor(side * 0.8), puffs.width, side, 0);
  puffs.maskPattern(0, 0, puffs.width, puffs.height, PATTERNS.gray);
  b.blit(puffs, x, y);
}

function drawSky(b: Bitmap, night: boolean, tick: number): void {
  const x = Math.floor(b.width * 0.82);
  const y = Math.floor(b.height * 0.16);
  if (night) {
    for (let row = 0; row < b.height * 0.6; row++) {
      for (let column = 0; column < b.width; column++) {
        if (tileHash(column, row) < STAR_SHARE) b.set(column, row);
      }
    }
    b.disc(x, y, 9).disc(x + 4, y - 3, 8, 0);
    return;
  }
  b.disc(x, y, 7);
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray * Math.PI) / 4;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    b.line(x + dx * 10 - 0.5, y + dy * 10 - 0.5, x + dx * 13 - 0.5, y + dy * 13 - 0.5);
  }
  for (const { share, row, speed, side } of CLOUDS) {
    const span = b.width + side * 2;
    const left = Math.floor((share * span + tick * speed) % span) - side * 2;
    drawCloud(b, left, Math.floor(row * b.height), side);
  }
}

export function drawTown(
  ground: Bitmap,
  residents: readonly Resident[],
  night: boolean,
  tick: number,
): Bitmap {
  const b = new Bitmap(ground.width, ground.height);
  drawSky(b, night, tick);
  b.blit(ground, 0, 0);
  for (const resident of residents) drawResident(b, resident, tick);
  return b.fillRect(0, ground.height - GROUND_ROWS, ground.width, GROUND_ROWS);
}
