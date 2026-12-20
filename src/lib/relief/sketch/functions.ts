import { Bitmap } from '../core/raster';
import { SketchDrawing } from './models';
import { Point, Stroke } from './types';

/** Samples taken per pixel of travel, both when smoothing and when laying the pen down. */
const SAMPLES_PER_PIXEL = 2;

const distance = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/** One axis of a uniform Catmull-Rom segment from `b` to `c` at `t`. */
function catmullRom(a: number, b: number, c: number, d: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
  );
}

/** Smooths a polyline into a fluid curve (Catmull-Rom), sampled every half pixel. */
export function smoothStroke(points: Stroke): Point[] {
  if (points.length < 3) return [...points];
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const steps = Math.max(2, Math.ceil(distance(p1, p2) * SAMPLES_PER_PIXEL));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([
        catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      ]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Total length of a set of strokes, in pixels. */
export function strokeLength(strokes: readonly Stroke[]): number {
  let total = 0;
  for (const stroke of strokes) {
    for (let i = 1; i < stroke.length; i++) total += distance(stroke[i - 1], stroke[i]);
  }
  return total;
}

/** The point the pen has reached after `length` pixels of drawing. */
export function penAt(strokes: readonly Stroke[], length: number): Point | undefined {
  let left = length;
  let last: Point | undefined;
  for (const stroke of strokes) {
    for (let i = 1; i < stroke.length; i++) {
      const segment = distance(stroke[i - 1], stroke[i]);
      if (left <= segment) return lerp(stroke[i - 1], stroke[i], segment ? left / segment : 0);
      left -= segment;
      last = stroke[i];
    }
  }
  return last;
}

/** Lays the strokes down with a square pen, up to `drawn` pixels of their length. */
export function sketchBitmap({
  width,
  height,
  strokes,
  drawn,
  pen,
  framed,
}: SketchDrawing): Bitmap {
  const b = new Bitmap(width, height);
  const dab = ([x, y]: Point) =>
    b.fillRect(Math.round(x - pen / 2), Math.round(y - pen / 2), pen, pen);
  let left = drawn;
  for (const stroke of strokes) {
    if (left <= 0) break;
    if (stroke.length) dab(stroke[0]);
    for (let i = 1; i < stroke.length && left > 0; i++) {
      const segment = distance(stroke[i - 1], stroke[i]);
      const reached = Math.min(1, left / (segment || 1));
      const steps = Math.max(1, Math.ceil(segment * reached * SAMPLES_PER_PIXEL));
      for (let s = 1; s <= steps; s++) dab(lerp(stroke[i - 1], stroke[i], (s / steps) * reached));
      left -= segment;
    }
  }
  if (framed) b.frameRect(0, 0, b.width, b.height);
  return b;
}
