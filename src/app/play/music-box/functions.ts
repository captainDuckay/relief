import { Bitmap, PixelPoint, PixelSize, QUIET_INK } from '../../../lib/relief';
import { copyBitmap } from '../functions';
import { Random } from '../types';
import { NOTES, STEPS } from './constants';

const LOWEST_NOTE_HZ = 196;
const SEMITONES_PER_OCTAVE = 12;
const PENTATONIC: readonly number[] = [0, 2, 4, 7, 9];

/** The pitch of a row: five notes to the octave that never clash, the lowest at the bottom. */
export function noteFrequency(row: number): number {
  const step = NOTES - 1 - row;
  const semitones =
    Math.floor(step / PENTATONIC.length) * SEMITONES_PER_OCTAVE +
    PENTATONIC[step % PENTATONIC.length];
  return LOWEST_NOTE_HZ * 2 ** (semitones / SEMITONES_PER_OCTAVE);
}

export const notesAt = (tune: Bitmap, step: number): number[] =>
  Array.from({ length: tune.height }, (_, row) => row).filter((row) => tune.get(step, row));

function neighbours(tune: Bitmap, x: number, y: number): number {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      count += tune.get((x + dx + tune.width) % tune.width, (y + dy + tune.height) % tune.height);
    }
  }
  return count;
}

const FEWEST_NOTES = 9;
const NEW_NOTES = 5;

export function withNewNotes(tune: Bitmap, count: number, random: Random): Bitmap {
  const next = copyBitmap(tune);
  for (let i = 0; i < count; i++) next.set(random() * tune.width, random() * tune.height);
  return next;
}

/** The next bar, by the rules of Conway's Game of Life. A tune about to die out gets new notes. */
export function nextBar(tune: Bitmap, random: Random): Bitmap {
  const next = new Bitmap(tune.width, tune.height);
  for (let y = 0; y < tune.height; y++) {
    for (let x = 0; x < tune.width; x++) {
      const around = neighbours(tune, x, y);
      if (around === 3 || (around === 2 && tune.get(x, y))) next.set(x, y);
    }
  }
  const settled = next.data.every((note, i) => note === tune.data[i]);
  return settled || next.litCount() < FEWEST_NOTES ? withNewNotes(next, NEW_NOTES, random) : next;
}

const STAGE_MARGIN = 6;

interface Grid {
  readonly cell: number;
  readonly left: number;
  readonly top: number;
}

function gridOn({ width, height }: PixelSize): Grid {
  const cell = Math.max(
    3,
    Math.floor(Math.min((width - 2 * STAGE_MARGIN) / STEPS, (height - 2 * STAGE_MARGIN) / NOTES)),
  );
  return {
    cell,
    left: Math.floor((width - cell * STEPS) / 2),
    top: Math.floor((height - cell * NOTES) / 2),
  };
}

/** The note under a tile of the stage, or null beside them. */
export function noteUnder(point: PixelPoint, stage: PixelSize): PixelPoint | null {
  const { cell, left, top } = gridOn(stage);
  const x = Math.floor((point.x - left) / cell);
  const y = Math.floor((point.y - top) / cell);
  return x >= 0 && y >= 0 && x < STEPS && y < NOTES ? { x, y } : null;
}

/** Tiles a struck note swells by, for each tick since it sounded. */
const SWELL: readonly number[] = [2, 2, 1, 1];

export function drawTune(
  tune: Bitmap,
  playhead: number,
  ticksSince: number,
  stage: PixelSize,
): Bitmap {
  const b = new Bitmap(stage.width, stage.height);
  const { cell, left, top } = gridOn(stage);
  const x = left + playhead * cell + Math.floor(cell / 2);
  for (let y = 1; y < stage.height; y += 2) b.set(x, y, QUIET_INK);
  for (let row = 0; row < NOTES; row++) {
    for (let step = 0; step < STEPS; step++) {
      const cx = left + step * cell;
      const cy = top + row * cell;
      if (!tune.get(step, row)) {
        const middle = Math.floor(cell / 2) - 1;
        b.fillRect(cx + middle, cy + middle, 3, 3, 0);
        b.set(cx + middle + 1, cy + middle + 1, QUIET_INK);
        continue;
      }
      const swell = step === playhead ? (SWELL[ticksSince] ?? 0) : 0;
      const inset = Math.max(1, Math.floor(cell / 6)) + 1 - swell;
      const side = cell - 2 * inset + 1;
      b.fillRect(cx, cy, cell, cell, 0);
      b.fillRound(cx + inset, cy + inset, side, side, Math.floor(side / 3));
      if (step === playhead) {
        const hole = Math.max(2, Math.floor(side / 3));
        const at = Math.floor((side - hole) / 2);
        b.fillRound(cx + inset + at, cy + inset + at, hole, hole, 1, 0);
      }
    }
  }
  return b;
}
