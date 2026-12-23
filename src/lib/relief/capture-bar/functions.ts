import { MenuItem } from '../menu/models';
import { DELAYS, NO_WINDOWS } from './constants';
import { CaptureOptions, CaptureWindow } from './models';

/** How a delay is named, on its menu and in it. */
export const delayLabel = (seconds: number): string =>
  seconds ? `In ${seconds} seconds` : 'At once';

export const delayMenu = (chosen: number): MenuItem[] =>
  DELAYS.map((seconds) => ({
    value: String(seconds),
    label: delayLabel(seconds),
    checked: seconds === chosen,
  }));

export const windowMenu = (windows: readonly CaptureWindow[], chosen: string): MenuItem[] =>
  windows.length
    ? windows.map(({ id, label }) => ({ value: id, label, checked: id === chosen }))
    : [...NO_WINDOWS];

export const confirmLabel = ({ kind }: CaptureOptions): string =>
  kind === 'picture' ? 'Take Picture' : 'Start Recording';

/** A window has to be chosen before one can be captured. */
export const canCapture = (
  { subject, window }: CaptureOptions,
  windows: readonly CaptureWindow[],
): boolean => subject !== 'window' || windows.some(({ id }) => id === window);
