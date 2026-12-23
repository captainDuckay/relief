import { AppFrame } from '../apps/models';
import { ProgramWindow } from '../machine/models';

/** What a window's frame and title bar add to its content, in tiles. */
const FRAME_WIDTH = 3;
const FRAME_HEIGHT = 20;
const FIRST = { x: 34, y: 14 } as const;
const STEP = 14;
const STEPS = 6;

/** How many tiles wide and high a window is around content of so many pixels. */
export const windowAround = (
  width: number,
  height: number,
  pitch: number,
): Pick<AppFrame, 'width' | 'height'> => ({
  width: Math.ceil(width / pitch) + FRAME_WIDTH,
  height: Math.ceil(height / pitch) + FRAME_HEIGHT,
});

/** Where a program's window opens: at the size the program asks for, a step from the one before. */
export function openingFrame(window: ProgramWindow, pitch: number): AppFrame {
  const step = ((window.id - 1) % STEPS) * STEP;
  return {
    x: FIRST.x + step,
    y: FIRST.y + step,
    ...windowAround(window.width, window.height, pitch),
  };
}
