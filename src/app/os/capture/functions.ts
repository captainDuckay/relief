import { CaptureOptions, ScreenArea } from '../../../lib/relief';
import { ProgramWindowId, WindowId } from '../apps/types';
import { CaptureAsk, PixelArea } from '../machine/models';

/** How long a recording has gone on: `0:07`, `12:30`, `1:02:09`. */
export function recordingTime(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60].map((n) => `${n}`.padStart(2, '0'));
  const hours = Math.floor(seconds / 3600);
  return hours ? [hours, ...parts].join(':') : parts.join(':').replace(/^0/, '');
}

/** The whole pixels an area of tiles covers. */
export const inPixels = (area: ScreenArea, tileSize: number): PixelArea => ({
  x: Math.round(area.x * tileSize),
  y: Math.round(area.y * tileSize),
  width: Math.round(area.width * tileSize),
  height: Math.round(area.height * tileSize),
});

/** The tiles that cover a box of pixels. */
export function inTiles(box: PixelArea, tileSize: number): ScreenArea {
  const [x, y] = [box.x, box.y].map((at) => Math.round(at / tileSize));
  return {
    x,
    y,
    width: Math.round((box.x + box.width) / tileSize) - x,
    height: Math.round((box.y + box.height) / tileSize) - y,
  };
}

const programWindow = (id: string): number | null => {
  const [, number] = /^program-(\d+)$/.exec(id) ?? [];
  return number ? Number(number) : null;
};

/** What the computer is asked for. A window of the desktop itself is only an area to it. */
export const captureAsk = (options: CaptureOptions, area: PixelArea | null): CaptureAsk => ({
  kind: options.kind,
  pointer: options.pointer,
  area: options.subject === 'screen' ? null : area,
  window: options.subject === 'window' ? programWindow(options.window) : null,
});

export const windowSelector = (id: WindowId | ProgramWindowId): string => `[data-window="${id}"]`;
