import {
  RadioOption,
  ReliefContrast,
  ReliefHueName,
  SegmentOption,
} from '../../../lib/relief';
import { Density, WallpaperPattern } from './types';

export const TONE_OPTIONS: readonly RadioOption[] = [
  { value: 'deep', label: 'Deep' },
  { value: 'pale', label: 'Pale' },
  { value: 'night', label: 'Night' },
];

export const DENSITY_OPTIONS: readonly SegmentOption[] = [
  { value: 'dense', label: 'Dense' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
];

export const DENSITY_PITCH: Readonly<Record<Density, number>> = {
  dense: 2,
  standard: 3,
  large: 4,
};

export const DENSE_BELOW_PX = 700;

export const PATTERN_OPTIONS: readonly RadioOption[] = [
  { value: 'plain', label: 'Plain' },
  { value: 'dust', label: 'Dust' },
  { value: 'light', label: 'Dots' },
  { value: 'stripes', label: 'Stripes' },
  { value: 'gray', label: 'Checks' },
];

export const HUE_OPTIONS: readonly RadioOption[] = (
  [
    'violet',
    'blue',
    'teal',
    'green',
    'amber',
    'rose',
    'graphite',
  ] satisfies ReliefHueName[]
).map((hue) => ({ value: hue, label: hue[0].toUpperCase() + hue.slice(1) }));

export const DEFAULT_PATTERN: WallpaperPattern = 'plain';

export const CONTRAST_STEPS: readonly (readonly [number, ReliefContrast])[] = [
  [90, 'high'],
  [70, 'standard'],
];
