import { QUIET_INK } from './constants';
import { cornerInsets } from './functions';
import { BlitMode, Ink, Pattern, PixelInk } from './types';

/**
 * A 1-bit raster: the only drawing surface in Relief.
 *
 * Every component draws itself into a Bitmap in logical pixels, then the tile
 * painter turns each lit pixel into a tile. Nothing is ever drawn at a
 * fractional position or with anti-aliasing: a pixel is either lit or not.
 */
export class Bitmap {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;

  constructor(width: number, height: number) {
    this.width = Math.max(0, Math.floor(width));
    this.height = Math.max(0, Math.floor(height));
    this.data = new Uint8Array(this.width * this.height);
  }

  /** Builds a bitmap from rows of `#` (lit) and any other character (unlit). */
  static fromRows(rows: readonly string[]): Bitmap {
    const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
    const bitmap = new Bitmap(width, rows.length);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '#') bitmap.data[y * width + x] = 1;
      }
    });
    return bitmap;
  }

  get(x: number, y: number): number {
    return this.#contains(x, y) ? this.data[y * this.width + x] : 0;
  }

  set(x: number, y: number, ink: Ink = 1): void {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (!this.#contains(px, py)) return;
    const i = py * this.width + px;
    this.data[i] = ink === 'xor' ? (this.data[i] ? 0 : 1) : ink;
  }

  #contains(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  clear(): this {
    this.data.fill(0);
    return this;
  }

  fillRect(x: number, y: number, w: number, h: number, ink: Ink = 1): this {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, ink);
    }
    return this;
  }

  invertRect(x: number, y: number, w: number, h: number): this {
    return this.fillRect(x, y, w, h, 'xor');
  }

  hline(x: number, y: number, w: number, ink: Ink = 1): this {
    return this.fillRect(x, y, w, 1, ink);
  }

  vline(x: number, y: number, h: number, ink: Ink = 1): this {
    return this.fillRect(x, y, 1, h, ink);
  }

  /** A dotted line: every other pixel, aligned to the global grid. */
  dottedHline(x: number, y: number, w: number): this {
    for (let xx = x; xx < x + w; xx++) if ((xx + y) % 2 === 0) this.set(xx, y);
    return this;
  }

  frameRect(x: number, y: number, w: number, h: number, thickness = 1, ink: Ink = 1): this {
    for (let t = 0; t < thickness; t++) {
      this.hline(x + t, y + t, w - 2 * t, ink);
      this.hline(x + t, y + h - 1 - t, w - 2 * t, ink);
      this.vline(x + t, y + t + 1, h - 2 * t - 2, ink);
      this.vline(x + w - 1 - t, y + t + 1, h - 2 * t - 2, ink);
    }
    return this;
  }

  /**
   * Fills a rectangle with an 8×8 pattern. The pattern is anchored to the
   * bitmap origin, so neighbouring fills line up seamlessly.
   */
  fillPattern(x: number, y: number, w: number, h: number, pattern: Pattern, phase = 0): this {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (patternCovers(pattern, xx + phase, yy + phase)) this.set(xx, yy, 1);
      }
    }
    return this;
  }

  /** Clears every lit pixel that the pattern does not cover: a dithered mask. */
  maskPattern(x: number, y: number, w: number, h: number, pattern: Pattern): this {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (!patternCovers(pattern, xx, yy)) this.set(xx, yy, 0);
      }
    }
    return this;
  }

  /**
   * Paints the lit pixels of a rectangle in quiet ink: the same shapes, a
   * smaller step darker than the plane. For secondary text and hints.
   */
  quieten(x: number, y: number, w: number, h: number): this {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) if (this.get(xx, yy)) this.set(xx, yy, QUIET_INK);
    }
    return this;
  }

  /** Fills a rectangle with pixel-stepped round corners. */
  fillRound(x: number, y: number, w: number, h: number, r: number, ink: Ink = 1): this {
    const insets = cornerInsets(Math.min(r, Math.floor(w / 2), Math.floor(h / 2)));
    for (let row = 0; row < h; row++) {
      const edge = Math.min(row, h - 1 - row);
      const inset = edge < insets.length ? insets[edge] : 0;
      this.hline(x + inset, y + row, w - 2 * inset, ink);
    }
    return this;
  }

  /** Strokes a rectangle with pixel-stepped round corners. */
  frameRound(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    thickness = 1,
    ink: Ink = 1,
  ): this {
    if (ink === 'xor') {
      const ring = new Bitmap(w, h).frameRound(0, 0, w, h, r, thickness);
      return this.blit(ring, x, y, 'xor');
    }
    const ring = new Bitmap(w, h);
    ring.fillRound(0, 0, w, h, r, 1);
    ring.fillRound(
      thickness,
      thickness,
      w - 2 * thickness,
      h - 2 * thickness,
      Math.max(0, r - thickness),
      0,
    );
    return this.blit(ring, x, y, ink === 1 ? 'or' : 'clear');
  }

  /** A filled circle centred on (cx, cy) in pixel coordinates; centres may be half-pixels. */
  disc(cx: number, cy: number, radius: number, ink: Ink = 1): this {
    const r2 = radius * radius;
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r2) this.set(x, y, ink);
      }
    }
    return this;
  }

  /** A one-pixel line between two pixel centres (Bresenham), so it stays a clean staircase. */
  line(x0: number, y0: number, x1: number, y1: number, ink: Ink = 1): this {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, ink);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  ring(cx: number, cy: number, outer: number, inner: number, ink: Ink = 1): this {
    const o2 = outer * outer;
    const i2 = inner * inner;
    for (let y = Math.floor(cy - outer); y <= Math.ceil(cy + outer); y++) {
      for (let x = Math.floor(cx - outer); x <= Math.ceil(cx + outer); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = dx * dx + dy * dy;
        if (d <= o2 && d > i2) this.set(x, y, ink);
      }
    }
    return this;
  }

  /** Copies another bitmap onto this one; see {@link BlitMode}. */
  blit(src: Bitmap, x: number, y: number, mode: BlitMode = 'or'): this {
    for (let sy = 0; sy < src.height; sy++) {
      for (let sx = 0; sx < src.width; sx++) {
        const v = src.data[sy * src.width + sx];
        if (mode === 'copy') this.set(x + sx, y + sy, v as PixelInk);
        else if (v) this.set(x + sx, y + sy, BLIT_INK[mode]);
      }
    }
    return this;
  }

  /** Returns a copy grown by `n` pixels in every direction, for halos. */
  dilate(n = 1): Bitmap {
    const out = new Bitmap(this.width + 2 * n, this.height + 2 * n);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (!this.data[y * this.width + x]) continue;
        for (let dy = -n; dy <= n; dy++) {
          for (let dx = -n; dx <= n; dx++) out.set(x + n + dx, y + n + dy, 1);
        }
      }
    }
    return out;
  }

  /** Scales by an integer factor: "fat bits". */
  scale(factor: number): Bitmap {
    const f = Math.max(1, Math.floor(factor));
    const out = new Bitmap(this.width * f, this.height * f);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const v = this.data[y * this.width + x] as PixelInk;
        if (v) out.fillRect(x * f, y * f, f, f, v);
      }
    }
    return out;
  }

  litCount(): number {
    let n = 0;
    for (const v of this.data) if (v) n++;
    return n;
  }
}

const PATTERN_SIZE = 8;

function wrapToPattern(n: number): number {
  return ((n % PATTERN_SIZE) + PATTERN_SIZE) % PATTERN_SIZE;
}

/** Whether a pattern, tiled from the bitmap origin, lights the pixel at (x, y). */
function patternCovers(pattern: Pattern, x: number, y: number): boolean {
  return ((pattern[wrapToPattern(y)] >> (PATTERN_SIZE - 1 - wrapToPattern(x))) & 1) === 1;
}

const BLIT_INK: Readonly<Record<Exclude<BlitMode, 'copy'>, Ink>> = {
  or: 1,
  quiet: QUIET_INK,
  clear: 0,
  xor: 'xor',
};
