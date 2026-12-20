import { TimeDrafts, TimeField, TimeFocus } from './types';

/** Where the hand points: an angle clockwise from twelve, in radians, and a radius in pixels. */
export interface HandPosition {
  readonly angle: number;
  readonly radius: number;
}

/** A time of day on a 24-hour clock. */
export interface ClockTime {
  readonly hour: number;
  readonly minute: number;
}

/** A hit area as percentages of the picker's bitmap. */
export interface Placement {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Everything the picker draws, already resolved from its inputs and state. */
export interface TimePickerDrawing {
  readonly time: ClockTime;
  /** Typing instead of the dial: only the readout is drawn. */
  readonly entry: boolean;
  /** The box drawn solid, or null when none is being set. */
  readonly active: TimeField | null;
  readonly drafts: TimeDrafts;
  /** The box being typed in, or -1. */
  readonly editing: number;
  readonly focused: TimeFocus;
  readonly hand: HandPosition;
}
