const UPWARD_RESISTANCE = 4;
const DISMISS_FRACTION = 0.3;

/** How far a dragged sheet moves for a pointer moved `dy` down: upwards it resists, downwards it follows. */
export function sheetDragOffset(dy: number): number {
  return dy < 0 ? dy / UPWARD_RESISTANCE : dy;
}

/** Whether letting go of a sheet dragged `offset` down closes it. */
export function dismissesSheet(offset: number, sheetHeight: number): boolean {
  return offset > sheetHeight * DISMISS_FRACTION;
}
