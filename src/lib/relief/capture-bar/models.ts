import { CaptureKind, CaptureSubject } from './types';

/** How a capture is made. */
export interface CaptureOptions {
  readonly subject: CaptureSubject;
  readonly kind: CaptureKind;
  /** The mouse pointer is in it. */
  readonly pointer: boolean;
  /** Seconds before it is taken. */
  readonly delay: number;
  /** The id of the window it shows, for the subject `window`. */
  readonly window: string;
}

/** A window that can be captured. */
export interface CaptureWindow {
  readonly id: string;
  readonly label: string;
}
