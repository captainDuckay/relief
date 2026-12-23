import { InkBox, PaintedText } from './models';

const RGBA = 4;
const OPAQUE = 255;
const HALF = OPAQUE / 2;

/** Sums of a value over every rectangle that starts in the top left corner. */
function summed({ width, height }: PaintedText, valueAt: (i: number) => number): Float64Array {
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += valueAt(y * width + x);
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  return sums;
}

/** How many separate strokes a line crosses. */
function crossings(length: number, isInk: (i: number) => boolean): number {
  let count = 0;
  for (let i = 0; i < length; i++) if (isInk(i) && (i === 0 || !isInk(i - 1))) count++;
  return count;
}

/** Text painted large, ready to be measured in tiles of any size. */
export class TextMask {
  readonly baseline: number;
  /** The box around the ink; null for text that painted nothing. */
  readonly ink: InkBox | null;

  readonly #painted: PaintedText;
  readonly #cover: Float64Array;
  #light: Float64Array | null = null;

  constructor(painted: PaintedText) {
    this.#painted = painted;
    this.baseline = painted.baseline;
    this.#cover = summed(painted, (i) => painted.data[i * RGBA + 3] / OPAQUE);
    this.ink = this.#inkBox();
  }

  /** The share of a rectangle that is ink, from 0 to 1. Its sides may be between pixels. */
  cover(left: number, top: number, right: number, bottom: number): number {
    return this.#mean(this.#cover, left, top, right, bottom);
  }

  /** How light the ink in a rectangle is, from 0 to 1, or 1 where there is none. */
  lightness(left: number, top: number, right: number, bottom: number): number {
    const { data } = this.#painted;
    this.#light ??= summed(this.#painted, (i) => {
      const [r, g, b, a] = data.subarray(i * RGBA, i * RGBA + RGBA);
      return ((0.3 * r + 0.59 * g + 0.11 * b) / OPAQUE) * (a / OPAQUE);
    });
    const cover = this.cover(left, top, right, bottom);
    return cover ? this.#mean(this.#light, left, top, right, bottom) / cover : 1;
  }

  /** How many strokes a horizontal line crosses, as the font drew it. */
  strokesAcross(y: number): number {
    const row = Math.floor(y);
    return crossings(this.#painted.width, (x) => this.#isInk(x, row));
  }

  /** How many strokes a vertical line crosses. */
  strokesDown(x: number): number {
    const column = Math.floor(x);
    return crossings(this.#painted.height, (y) => this.#isInk(column, y));
  }

  #isInk(x: number, y: number): boolean {
    const { width, height, data } = this.#painted;
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    return data[(y * width + x) * RGBA + 3] > HALF;
  }

  #mean(sums: Float64Array, left: number, top: number, right: number, bottom: number): number {
    const area = (right - left) * (bottom - top);
    const sum =
      this.#sumTo(sums, right, bottom) -
      this.#sumTo(sums, left, bottom) -
      this.#sumTo(sums, right, top) +
      this.#sumTo(sums, left, top);
    return area > 0 ? sum / area : 0;
  }

  #sumTo(sums: Float64Array, x: number, y: number): number {
    const { width, height } = this.#painted;
    const cx = Math.max(0, Math.min(width, x));
    const cy = Math.max(0, Math.min(height, y));
    const [x0, y0] = [Math.min(width - 1, Math.floor(cx)), Math.min(height - 1, Math.floor(cy))];
    const [fx, fy] = [cx - x0, cy - y0];
    const at = (column: number, row: number) => sums[row * (width + 1) + column];
    const upper = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const lower = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return upper * (1 - fy) + lower * fy;
  }

  #inkBox(): InkBox | null {
    const { width, height } = this.#painted;
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!this.#isInk(x, y)) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
    }
    return right > left ? { left, top, right, bottom } : null;
  }
}
