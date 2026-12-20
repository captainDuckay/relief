import { MAX_CANVAS } from '../core/constants';
import { PixelSize, TileColors, TileGeometry } from '../core/models';

/**
 * Device pixels per CSS pixel for a bitmap: the device pixel ratio times the
 * plane's supersampling, but never so much that a canvas side passes
 * MAX_CANVAS. A huge plane trades supersampling for memory.
 */
export function canvasScale(
  devicePixelRatio: number,
  supersample: number,
  pitch: number,
  size: PixelSize,
): number {
  const largest = Math.max(size.width, size.height, 1) * pitch;
  return Math.max(devicePixelRatio, Math.min(devicePixelRatio * supersample, MAX_CANVAS / largest));
}

/** Everything a paint depends on besides the bitmap: equal keys can repaint only what changed. */
export function paintKey(geo: TileGeometry, colors: TileColors): string {
  return `${geo.device}|${geo.deviceScale}|${geo.margin}|${geo.shadowBlur}|${geo.castBlur}|${colors.ink}|${colors.shadow}|${colors.cast}|${colors.highlight}|${colors.quiet}`;
}

/** How far a reveal has come at `now`, from 0 to 1. */
export function revealProgress(now: number, start: number, durationMs: number): number {
  return Math.min(1, Math.max(0, (now - start) / durationMs));
}
