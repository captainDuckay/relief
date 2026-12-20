export interface SliderDrawing {
  /** Track length in pixels. */
  readonly length: number;
  /** Where the value lies between min and max, from 0 to 1. */
  readonly ratio: number;
  readonly valueText: string;
  readonly showValue: boolean;
  readonly pressed: boolean;
  readonly hovered: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
