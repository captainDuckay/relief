import { QUIET_INK } from '../../../lib/relief';
import { SandSceneOption } from './types';

/** The stage is its own memory: stone is full ink, sand is quiet ink. */
export const STONE = 1;
export const SAND = QUIET_INK;

export const SAND_SCENES: readonly SandSceneOption[] = [
  { value: 'word', label: 'Word' },
  { value: 'hourglass', label: 'Hourglass' },
];

export const SAND_USES: readonly string[] = [
  'Deleting: the words fall into the trash',
  'A timer to read from across the room',
  'An inbox that piles up while you are away',
];
