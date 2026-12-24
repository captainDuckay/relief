import { ButtonGroupOption } from '../../../lib/relief';

export const LENS_SUBJECTS: readonly ButtonGroupOption[] = [
  { value: 'planet', label: 'Planet' },
  { value: 'donut', label: 'Donut' },
  { value: 'camera', label: 'You' },
];

export const LENS_USES: readonly string[] = [
  'Portraits that belong to the page they are on',
  'A video call that hides the kitchen',
  'Turning a product round in two shades',
];

/** The order an 8 × 8 block of tiles lights up in as it gets brighter (Bayer). */
export const DITHER_ORDER: readonly number[] = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28,
  52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7,
  39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];
