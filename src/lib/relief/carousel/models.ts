import { Bitmap } from '../core/raster';
import { PictureName } from './types';

export interface CarouselItem {
  readonly title: string;
  readonly picture: PictureName;
}

/** A horizontal window onto the stage, in pixels. */
export interface StageWindow {
  readonly x: number;
  readonly width: number;
}

/** A pointer sample while dragging: when, and where the carousel was, in items. */
export interface DragSample {
  readonly time: number;
  readonly offset: number;
}

/** Everything the stage draws, already resolved from inputs and state. */
export interface CarouselDrawing {
  readonly width: number;
  readonly height: number;
  readonly largeWidth: number;
  readonly items: readonly CarouselItem[];
  readonly pictures: readonly Bitmap[];
  readonly windows: readonly (StageWindow | null)[];
  readonly focusRing: number;
}
