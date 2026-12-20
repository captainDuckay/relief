export interface SwitchDrawing {
  /** Empty when the label is not drawn. */
  readonly label: string;
  /** 0 is off, 1 is on; values between are the thumb on its way. */
  readonly travel: number;
  readonly pressed: boolean;
  readonly focusVisible: boolean;
  readonly disabled: boolean;
}
