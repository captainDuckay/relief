import { RadioOption } from '../../../lib/relief';

export const ROTATION_OPTIONS: readonly RadioOption[] = [
  { value: '0', label: 'Not at all' },
  { value: '90', label: 'To the right' },
  { value: '270', label: 'To the left' },
  { value: '180', label: 'Upside down' },
];

export const NIGHT_COLOURS_OPTIONS: readonly RadioOption[] = [
  { value: 'never', label: 'Never' },
  { value: 'sunset', label: 'At night' },
  { value: 'always', label: 'Always' },
];

/** How long a new way to show the picture waits for someone to say that they can see it. */
export const KEEP_SECONDS = 15;
