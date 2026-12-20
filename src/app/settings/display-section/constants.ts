import { SegmentOption } from '../../../lib/relief';

export const DENSITY_OPTIONS: readonly SegmentOption[] = [
  { value: '2', label: 'Dense' },
  { value: '3', label: 'Standard' },
  { value: '4', label: 'Large' },
];

export const HUE_OPTIONS: readonly SegmentOption[] = [
  { value: 'teal', label: 'Teal' },
  { value: 'violet', label: 'Violet' },
  { value: 'amber', label: 'Amber' },
  { value: 'graphite', label: 'Graphite' },
];
