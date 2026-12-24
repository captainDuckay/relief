import { ButtonGroupOption } from '../../../lib/relief';

/** Heights at which each sheet of tiles begins, from the beach to the peak. */
export const LEVELS: readonly number[] = [0.32, 0.46, 0.6, 0.74, 0.88];

export const LEVEL_ELEVATION = 2;

export const SCULPT_TOOLS: readonly ButtonGroupOption[] = [
  { value: 'raise', label: 'Raise', icon: 'plus' },
  { value: 'dig', label: 'Dig', icon: 'minus' },
];

export const ISLAND_USES: readonly string[] = [
  'A map of anything with highs and lows',
  'Your year: busy weeks are mountains, holidays are sea',
  'Layers of a document, seen from above',
];
