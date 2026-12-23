import { MenuItem } from '../menu/models';
import { SegmentOption } from '../segmented/models';
import { CaptureOptions } from './models';

export const DEFAULT_CAPTURE: CaptureOptions = {
  subject: 'screen',
  kind: 'picture',
  pointer: false,
  delay: 0,
  window: '',
};

export const SUBJECT_OPTIONS: readonly SegmentOption[] = [
  { value: 'screen', label: 'Screen', icon: 'display' },
  { value: 'window', label: 'Window', icon: 'window' },
  { value: 'area', label: 'Area', icon: 'area' },
];

export const KIND_OPTIONS: readonly SegmentOption[] = [
  { value: 'picture', label: 'Picture', icon: 'camera' },
  { value: 'recording', label: 'Recording', icon: 'record' },
];

export const DELAYS: readonly number[] = [0, 3, 10];

export const NO_WINDOWS: readonly MenuItem[] = [{ label: 'No windows are open', disabled: true }];
