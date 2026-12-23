import { SegmentOption } from '../segmented/models';
import { RadioOption } from '../radio/models';

export const MAX_COPIES = 99;

export const PAPER_OPTIONS: readonly SegmentOption[] = [
  { value: 'A4', label: 'A4' },
  { value: 'A3', label: 'A3' },
  { value: 'Letter', label: 'Letter' },
];

export const ORIENTATION_OPTIONS: readonly RadioOption[] = [
  { value: 'portrait', label: 'Upright' },
  { value: 'landscape', label: 'Sideways' },
];

export const PAGES_OPTIONS: readonly RadioOption[] = [
  { value: 'all', label: 'All' },
  { value: 'some', label: 'Some' },
];
