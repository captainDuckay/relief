/** The top and bottom of something on the screen, in pixels. */
interface Extent {
  readonly top: number;
  readonly bottom: number;
}

/** Whether the keyboard goes to the top, so that it does not cover what is typed in. */
export const isInTheWay = (field: Extent, screenHeight: number, keyboardHeight: number): boolean =>
  field.bottom > screenHeight - keyboardHeight && field.top > keyboardHeight;
