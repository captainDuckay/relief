import { ButtonGroupOption } from '../../../lib/relief';
import { PictureName } from './types';

/** The box never gets a brick more: what a picture does not need lies on the floor. */
export const BRICK_COUNT = 4200;

/** The side of the square a picture is built in. */
export const PICTURE_SIDE = 84;

export const PICTURE_CHOICES: readonly ButtonGroupOption[] = [
  { value: 'rocket', label: 'Rocket' },
  { value: 'cat', label: 'Cat' },
  { value: 'clock', label: 'Clock' },
];

export const MORE_PICTURE_CHOICES: readonly ButtonGroupOption[] = [
  { value: 'whale', label: 'Whale' },
  { value: 'house', label: 'House' },
  { value: 'word', label: 'Word' },
];

/** The pictures the box builds by itself until someone picks one. */
export const TOUR: readonly PictureName[] = ['rocket', 'whale', 'house', 'cat', 'clock'];

export const TOUR_MS = 5200;

export const BRICK_BOX_USES: readonly string[] = [
  'A loading screen that ends as the thing it loaded',
  'A budget: move bricks, never add any',
  'A clock on a wall, rebuilt every second',
];
