/* oxlint-disable */
/**
 * The pixel loops, in the part of TypeScript that `compile.mjs` can turn into C.
 * They run as they are in any engine, which is what their compiled form is tested against.
 * Numbers in `p` are whole unless they are read into an `f64`.
 */
export type i32 = number;
export type f64 = number;

/** Darkens the picture under a bitmap's shadow; tints it where the shadow's own plane is not below. */
export function shade(
  pixels: Uint8ClampedArray,
  paper: Uint16Array,
  shadow: Uint8Array,
  p: Float64Array,
): void {
  const W: i32 = p[0],
    x0: i32 = p[1],
    y0: i32 = p[2],
    x1: i32 = p[3],
    y1: i32 = p[4];
  const sw: i32 = p[5],
    left: i32 = p[6],
    top: i32 = p[7],
    g: i32 = p[8];
  const strength: f64 = p[9],
    sr: f64 = p[10],
    sg: f64 = p[11],
    sb: f64 = p[12];
  for (let y: i32 = y0; y < y1; y++) {
    let i: i32 = (y - top) * sw + x0 - left;
    let o: i32 = (y * W + x0) * 4;
    for (let x: i32 = x0; x < x1; x++) {
      const a: i32 = shadow[i];
      if (a !== 0) {
        const k: f64 = a * strength;
        if (paper[y * W + x] >= g) {
          pixels[o] = pixels[o] * (1 - k + (k * sr) / 255);
          pixels[o + 1] = pixels[o + 1] * (1 - k + (k * sg) / 255);
          pixels[o + 2] = pixels[o + 2] * (1 - k + (k * sb) / 255);
        } else {
          pixels[o] = pixels[o] * (1 - k) + k * sr;
          pixels[o + 1] = pixels[o + 1] * (1 - k) + k * sg;
          pixels[o + 2] = pixels[o + 2] * (1 - k) + k * sb;
        }
      }
      i++;
      o += 4;
    }
  }
}

function blend(back: f64, ink: f64, on: i32, screen: i32, a: i32): f64 {
  let mixed: f64 = ink;
  if (on !== 0) {
    if (screen !== 0) mixed = 255 - ((255 - back) * (255 - ink)) / 255;
    else mixed = (back * ink) / 255;
  }
  if (a === 255) return mixed;
  return back + ((mixed - back) * a) / 255;
}

/** Prints a bitmap's tiles, each a `d` by `d` stamp in one of two inks. */
export function ink(
  pixels: Uint8ClampedArray,
  paper: Uint16Array,
  bitmap: Uint8Array,
  tile: Uint8Array,
  p: Float64Array,
): void {
  const W: i32 = p[0],
    x0: i32 = p[1],
    y0: i32 = p[2],
    x1: i32 = p[3],
    y1: i32 = p[4];
  const bw: i32 = p[5],
    bh: i32 = p[6],
    d: i32 = p[7],
    ox: i32 = p[8],
    oy: i32 = p[9],
    g: i32 = p[10],
    screen: i32 = p[11];
  for (let ty: i32 = 0; ty < bh; ty++) {
    if (oy + ty * d + d <= y0 || oy + ty * d >= y1) continue;
    for (let tx: i32 = 0; tx < bw; tx++) {
      const v: i32 = bitmap[ty * bw + tx];
      if (v === 0) continue;
      const at: i32 = 9 + v * 3;
      const r: f64 = p[at],
        gg: f64 = p[at + 1],
        b: f64 = p[at + 2];
      const px: i32 = ox + tx * d;
      if (px + d <= x0 || px >= x1) continue;
      for (let y: i32 = 0; y < d; y++) {
        const yy: i32 = oy + ty * d + y;
        if (yy < y0 || yy >= y1) continue;
        for (let x: i32 = 0; x < d; x++) {
          const a: i32 = tile[y * d + x];
          const xx: i32 = px + x;
          if (a === 0 || xx < x0 || xx >= x1) continue;
          const o: i32 = (yy * W + xx) * 4;
          const on: i32 = paper[yy * W + xx] >= g ? 1 : 0;
          pixels[o] = blend(pixels[o], r, on, screen, a);
          pixels[o + 1] = blend(pixels[o + 1], gg, on, screen, a);
          pixels[o + 2] = blend(pixels[o + 2], b, on, screen, a);
        }
      }
    }
  }
}

/** The dither behind a dialog: the top right and bottom left of every 2 by 2 tiles go dark. */
export function veil(pixels: Uint8ClampedArray, p: Float64Array): void {
  const W: i32 = p[0],
    x0: i32 = p[1],
    y0: i32 = p[2],
    x1: i32 = p[3],
    y1: i32 = p[4],
    u: i32 = p[5];
  for (let y: i32 = y0; y < y1; y++)
    for (let x: i32 = x0; x < x1; x++) {
      const right: i32 = Math.floor(x / u) & 1;
      const low: i32 = Math.floor(y / u) & 1;
      if (right === low) continue;
      const o: i32 = (y * W + x) * 4;
      pixels[o] = pixels[o] * 0.58 + 10 * 0.42;
      pixels[o + 1] = pixels[o + 1] * 0.58;
      pixels[o + 2] = pixels[o + 2] * 0.58 + 30 * 0.42;
    }
}

/** Fills a rectangle with paper of the stacking context `g`, one colour per row. */
export function lay(
  words: Uint32Array,
  paper: Uint16Array,
  colours: Uint32Array,
  p: Float64Array,
): void {
  const W: i32 = p[0],
    x0: i32 = p[1],
    y0: i32 = p[2],
    x1: i32 = p[3],
    y1: i32 = p[4],
    g: i32 = p[5];
  for (let y: i32 = y0; y < y1; y++) {
    for (let i: i32 = y * W + x0; i < y * W + x1; i++) {
      words[i] = colours[y - y0];
      paper[i] = g;
    }
  }
}

/** Blurs the cells of a bitmap's lit tiles, from the summed profile of one tile per axis. */
export function blur(
  out: Float32Array,
  line: Float32Array,
  bitmap: Uint8Array,
  px: Float32Array,
  py: Float32Array,
  p: Float64Array,
): void {
  const W: i32 = p[0],
    H: i32 = p[1],
    bw: i32 = p[2],
    bh: i32 = p[3],
    d: i32 = p[4],
    m: i32 = p[5];
  const rx: i32 = p[6],
    ry: i32 = p[7],
    nx: i32 = p[8],
    ny: i32 = p[9];
  const fill: f64 = p[10];
  for (let ty: i32 = 0; ty < bh; ty++) {
    let any: i32 = 0;
    for (let x: i32 = 0; x < W; x++) line[x] = 0;
    for (let tx: i32 = 0; tx < bw; tx++) {
      if (bitmap[ty * bw + tx] === 0) continue;
      any = 1;
      const at: i32 = m + tx * d - rx;
      for (let i: i32 = Math.max(0, -at); i < Math.min(nx, W - at); i++)
        line[at + i] += px[i] * fill;
    }
    if (any === 0) continue;
    const top: i32 = m + ty * d - ry;
    for (let j: i32 = Math.max(0, -top); j < ny; j++) {
      if (top + j >= H) break;
      const o: i32 = (top + j) * W;
      const w: f64 = py[j];
      for (let x: i32 = 0; x < W; x++) out[o + x] += line[x] * w;
    }
  }
}

/** Joins the contact and the cast shadow into one coverage per pixel, and clears it under lit tiles. */
export function settle(
  shadow: Uint8Array,
  contact: Float32Array,
  cast: Float32Array,
  bitmap: Uint8Array,
  tile: Uint8Array,
  p: Float64Array,
): void {
  const W: i32 = p[0],
    H: i32 = p[1],
    bw: i32 = p[2],
    bh: i32 = p[3],
    d: i32 = p[4],
    m: i32 = p[5];
  const alpha: f64 = p[6],
    share: f64 = p[7];
  for (let i: i32 = 0; i < W * H; i++) {
    const a: f64 = Math.min(1, contact[i]) * alpha;
    const b: f64 = Math.min(1, cast[i]) * alpha * share;
    shadow[i] = Math.round(255 * (a + b * (1 - a)));
  }
  for (let ty: i32 = 0; ty < bh; ty++)
    for (let tx: i32 = 0; tx < bw; tx++) {
      if (bitmap[ty * bw + tx] === 0) continue;
      for (let y: i32 = 0; y < d; y++) {
        const o: i32 = (m + ty * d + y) * W + m + tx * d;
        for (let x: i32 = 0; x < d; x++)
          shadow[o + x] = Math.round((255 - tile[y * d + x]) * Math.min(1, contact[o + x]) * alpha);
      }
    }
}

/** Every loop above, where the compositor calls them. A host may put the compiled ones in their place. */
export const kernels = { shade, ink, veil, lay, blur, settle };
