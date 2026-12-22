/* oxlint-disable */
/** Composites the box tree into one RGBA framebuffer. Tiles are drawn from their 1-bit bitmaps. */
import { gaussianKernel, tileFillFraction } from '../../../src/lib/relief/core/functions.ts';
import type { TileColors, TileGeometry } from '../../../src/lib/relief/core/models.ts';
import type { Bitmap } from '../../../src/lib/relief/core/raster.ts';
import { revealOrder, revealScale } from '../../../src/lib/relief/core/functions.ts';
import { Colour, colour, labToRgb, length, px, split, viewport } from './css.ts';
import type { StageElement } from './dom.ts';
import { Box } from './layout.ts';
import { kernels } from '../kernels/kernels.ts';

export interface TilePaint {
  bitmap: Bitmap;
  geo: TileGeometry;
  colors: TileColors;
  progress: number;
  direction: Parameters<typeof revealOrder>[4];
  settled: boolean;
}

type Clip = [x0: number, y0: number, x1: number, y1: number];

/** A bitmap's shadow, and one tile's coverage, kept for as long as the bitmap is. */
interface Sprite {
  key: string;
  shadow: Uint8Array | null;
  w: number;
  h: number;
  margin: number;
  tile: Uint8Array;
}
const sprites = new WeakMap<Bitmap, Sprite>();
const tileMasks = new Map<string, Uint8Array>();

function tileMask(geo: TileGeometry): Uint8Array {
  const { device: d, gap, radius: r } = geo;
  const key = `${d}|${gap}|${r}`;
  let m = tileMasks.get(key);
  if (m) return m;
  m = new Uint8Array(d * d);
  const size = d - gap;
  const inset = Math.floor(gap / 2);
  const S = 8;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const px = x + (i + 0.5) / S;
          const py = y + (j + 0.5) / S;
          const dx = px < r ? r - px : px > size - r ? px - (size - r) : 0;
          const dy = py < r ? r - py : py > size - r ? py - (size - r) : 0;
          if (dx * dx + dy * dy <= r * r || !dx || !dy) hit++;
        }
      m[(y + inset) * d + x + inset] = Math.round((hit * 255) / (S * S));
    }
  tileMasks.set(key, m);
  return m;
}

/** A true Gaussian over the tiles' cells, for the cast shadow: a tile's profile, summed per row. */
function trueBlur(
  out: Float32Array,
  W: number,
  H: number,
  bitmap: Bitmap,
  geo: TileGeometry,
  sigma: number,
  ox: number,
  oy: number,
): void {
  const { width: bw, height: bh, data } = bitmap;
  const d = geo.device;
  const m = geo.margin;
  const fill = tileFillFraction(geo);
  const profile = (o: number) => {
    const k = gaussianKernel(sigma, o);
    const p = new Float32Array(d + 2 * k.radius);
    for (let x = 0; x < d; x++) for (let i = 0; i < k.weights.length; i++) p[x + i] += k.weights[i];
    return { p, r: k.radius };
  };
  const { p: px, r: rx } = profile(ox);
  const { p: py, r: ry } = profile(oy);
  kernels.blur(
    out,
    new Float32Array(W),
    data as Uint8Array,
    px,
    py,
    Float64Array.of(W, H, bw, bh, d, m, rx, ry, px.length, py.length, fill),
  );
}

/** The contact shadow of tiles with gaps: each falls on its own cell and the three below and right. */
function contactBlur(out: Float32Array, W: number, bitmap: Bitmap, geo: TileGeometry): void {
  const { width: bw, height: bh, data } = bitmap;
  const d = geo.device;
  const mask = tileMask(geo);
  const kx = gaussianKernel(geo.shadowBlur / 2, geo.shadowX);
  const ky = gaussianKernel(geo.shadowBlur / 2, geo.shadowY);
  const n = 2 * d;
  const cell = new Float32Array(n * n);
  const row = new Float32Array(d * n);
  for (let y = 0; y < d; y++)
    for (let x = 0; x < d; x++) {
      const a = mask[y * d + x] / 255;
      if (a)
        for (let i = -kx.radius; i <= kx.radius; i++)
          if (x + i >= 0 && x + i < n) row[y * n + x + i] += a * kx.weights[i + kx.radius];
    }
  for (let y = 0; y < d; y++)
    for (let j = -ky.radius; j <= ky.radius; j++) {
      if (y + j < 0 || y + j >= n) continue;
      for (let x = 0; x < n; x++)
        cell[(y + j) * n + x] += row[y * n + x] * ky.weights[j + ky.radius];
    }
  const m = geo.margin;
  const H = bh * d + 2 * m;
  for (let ty = 0; ty < bh; ty++)
    for (let tx = 0; tx < bw; tx++) {
      if (!data[ty * bw + tx]) continue;
      for (let y = 0; y < n; y++) {
        if (m + ty * d + y >= H) break;
        const o = (m + ty * d + y) * W + m + tx * d;
        const w = Math.min(n, W - m - tx * d);
        for (let x = 0; x < w; x++) out[o + x] += cell[y * n + x];
      }
    }
}

const MAX_NEIGHBOURHOOD_SIGMA = 0.46;
const MAX_RAMPS = 100;

/** A gradient's colour part of the way down, as a pixel. */
function shadeAt(from: Colour, to: Colour, part: number): number {
  const t = Math.min(1, Math.max(0, part));
  let c = from.rgba;
  if (from !== to) {
    if (from.lab && to.lab) {
      const [a, z] = [from.lab, to.lab];
      c = labToRgb([
        a[0] + (z[0] - a[0]) * t,
        a[1] + (z[1] - a[1]) * t,
        a[2] + (z[2] - a[2]) * t,
        1,
      ]);
    } else
      c = [0, 1, 2, 3].map(
        (i) => from.rgba[i] + (to.rgba[i] - from.rgba[i]) * t,
      ) as unknown as typeof c;
  }
  return (
    ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0
  );
}

function spriteOf(t: TilePaint, withShadow: boolean): Sprite {
  const { bitmap, geo, colors } = t;
  const key = `${geo.device}|${geo.gap}|${geo.shadowBlur}|${geo.castBlur}|${geo.margin}|${colors.cast}|${colors.shadow}`;
  let s = sprites.get(bitmap);
  if (s && s.key === key && (s.shadow || !withShadow)) return s;
  const d = geo.device;
  const m = geo.margin;
  const W = bitmap.width * d + 2 * m;
  const H = bitmap.height * d + 2 * m;
  s = { key, shadow: null, w: W, h: H, margin: m, tile: tileMask(geo) };
  sprites.set(bitmap, s);
  if (!withShadow || !geo.shadowBlur) return s;
  const alpha = colour(colors.shadow)!.rgba[3];
  const contact = new Float32Array(W * H);
  const cast = new Float32Array(W * H);
  const sigma = geo.shadowBlur / 2 / d;
  if (sigma <= MAX_NEIGHBOURHOOD_SIGMA && geo.gap > 0) contactBlur(contact, W, bitmap, geo);
  else trueBlur(contact, W, H, bitmap, geo, geo.shadowBlur / 2, geo.shadowX, geo.shadowY);
  if (colors.cast > 0) trueBlur(cast, W, H, bitmap, geo, geo.castBlur / 2, geo.castX, geo.castY);
  const shadow = new Uint8Array(W * H);
  const { width: bw, height: bh, data } = bitmap;
  // Nothing falls on a lit tile; in the gaps between tiles only the contact shadow does.
  kernels.settle(
    shadow,
    contact,
    cast,
    data as Uint8Array,
    s.tile,
    Float64Array.of(W, H, bw, bh, d, m, alpha, Math.min(1, colors.cast)),
  );
  s.shadow = shadow;
  return s;
}

/** How a box looked in a frame: everything its pixels depend on, and the area they can be in. */
interface Mark {
  at: number;
  context: string;
  looks: unknown[];
  area: Clip;
}

const meet = (a: Clip, b: Clip): Clip => [
  Math.max(a[0], b[0]),
  Math.max(a[1], b[1]),
  Math.min(a[2], b[2]),
  Math.min(a[3], b[3]),
];

function markOf(b: Box, at: number, touched: number): Mark {
  const { p } = b;
  const vars = b.cs.vars;
  const t = b.el!.tiles as TilePaint | null;
  const clip = clips.get(b)!;
  const u = t ? px(vars['--rl-u']) : 0;
  let out =
    p['outline'] && p['outline'] !== 'none'
      ? px(split(p['outline'], ' ')[0]) + px(p['outline-offset'])
      : 0;
  let { w, h } = b;
  if (t) {
    out = Math.max(out, t.geo.margin / viewport.dpr + Math.ceil(u * 0.25) + 1);
    w = Math.max(w, (t.bitmap.width * t.geo.device) / viewport.dpr);
    h = Math.max(h, (t.bitmap.height * t.geo.device) / viewport.dpr);
  }
  return {
    at,
    context: `${isolates(b)}|${p['z-index'] ?? ''}`,
    looks: [
      b.ax,
      b.ay,
      b.w,
      b.h,
      clip[0],
      clip[1],
      clip[2],
      clip[3],
      p['visibility'],
      p['background'],
      p['background-attachment'],
      b.bor[0],
      p['border'],
      p['color'],
      p['outline'],
      p['outline-offset'],
      p['clip-path'],
      p['border-radius'],
      t,
      touched,
      u,
      t && vars['--rl-hover'],
      t && vars['--rl-press'],
      t && vars['--rl-ink-blend'],
    ],
    area: meet([b.ax - out, b.ay - out, b.ax + w + out, b.ay + h + out], clip),
  };
}

/** Takes the steps of a frame, back to front, for a host that draws them itself. Lengths are device pixels. */
export interface Sink {
  begin(): void;
  /** Paper: a gradient that starts at `top` and is `span` high, seen through a rectangle. */
  fill(
    el: StageElement | null,
    rect: Clip,
    top: number,
    span: number,
    from: Colour,
    to: Colour,
  ): void;
  tiles(el: StageElement, step: TileStep): void;
  /** The dither behind a dialog, in squares of this many pixels. */
  veil(unit: number): void;
  end(): void;
}
export interface TileStep {
  tiles: TilePaint;
  /** The bitmap to draw: the one in `tiles`, less what has not arrived yet. */
  lit: Uint8Array;
  clip: Clip;
  x: number;
  y: number;
  /** How far hovering moves the shadow, how far pressing sinks the ink, and what is left of the shadow. */
  lift: [x: number, y: number];
  sink: number;
  strength: number;
  screen: boolean;
}

export class Compositor {
  /** When set, frames go here and no pixel is touched. */
  sink: Sink | null = null;
  width = 0;
  height = 0;
  /** RGBA, premultiplication does not matter: the page is opaque. */
  pixels = new Uint8ClampedArray(0);
  /** Which stacking context last put paper on a pixel: tiles only blend into their own. */
  #paper = new Uint16Array(0);
  #group = 0;
  #groups = 0;
  /** Boxes in the order they were painted, for hit testing back to front. */
  order: Box[] = [];
  topLayer: StageElement[] = [];
  /** Called for an element that shows something from outside: an application's window. */
  foreign:
    | ((el: StageElement, x: number, y: number, w: number, h: number, clip: Clip) => boolean)
    | null = null;

  resize(w: number, h: number): void {
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    if (this.sink) return;
    this.pixels = new Uint8ClampedArray(w * h * 4);
    this.#paper = new Uint16Array(w * h);
    this.#whole = true;
  }

  /** The steps of this frame, back to front: a box in its stacking context, or the veil behind a dialog. */
  #steps: { box: Box | null; group: number }[] = [];
  #seen = new Map<StageElement, Mark>();
  #whole = true;
  #touched = new WeakMap<StageElement, number>();
  /** The rectangles the last paint changed, in device pixels. */
  damage: Clip[] = [];

  /** Says that what `foreign` shows for an element is new. */
  touch(el: StageElement): void {
    this.#touched.set(el, (this.#touched.get(el) ?? 0) + 1);
  }
  /** Makes the next paint start from nothing. */
  forget(): void {
    this.#whole = true;
  }

  paint(root: Box, topLayer: StageElement[]): void {
    const page: Clip = [0, 0, viewport.width, viewport.height];
    if (
      topLayer.length !== this.topLayer.length ||
      topLayer.some((el, i) => el !== this.topLayer[i])
    )
      this.#whole = true;
    this.order = [];
    this.#steps = [];
    this.topLayer = [...topLayer];
    this.#group = this.#groups = 0;
    clipTree(root, page, root);
    this.#context(root);
    for (const el of topLayer) {
      const b = el.box as Box | null;
      if (!b) continue;
      this.#steps.push({ box: null, group: this.#group });
      const g = this.#group;
      this.#group = ++this.#groups;
      this.#context(b);
      this.#group = g;
    }
    const s = viewport.dpr;
    const body = root.kids[0]?.kids.find((b) => b.el?.localName === 'body');
    if (this.sink) {
      this.sink.begin();
      if (body) this.#fill(page, body, body.p['background'], page, true);
      for (const { box } of this.#steps) {
        if (box) this.#self(box, page);
        else this.sink.veil(Math.max(1, Math.round(this.unit * s)));
      }
      this.sink.end();
      return;
    }
    this.damage = this.#changes(page);
    for (const d of this.damage) {
      for (let y = d[1]; y < d[3]; y++)
        this.#paper.fill(0, y * this.width + d[0], y * this.width + d[2]);
      const within: Clip = [d[0] / s, d[1] / s, d[2] / s, d[3] / s];
      this.#group = 0;
      // The body's background covers the page.
      if (body) this.#fill(page, body, body.p['background'], within, true);
      for (const { box, group } of this.#steps) {
        this.#group = group;
        if (box) this.#self(box, within);
        else this.#backdrop(d);
      }
    }
  }

  /** What to repaint: where anything that looks different now is, or was. */
  #changes(page: Clip): Clip[] {
    const all = this.#whole;
    const was = this.#seen;
    const seen = new Map<StageElement, Mark>();
    let whole = all;
    let last = -1;
    const found: Clip[] = [];
    this.order.forEach((b, at) => {
      const el = b.el;
      if (!el) return;
      const mark = markOf(b, at, this.#touched.get(el) ?? 0);
      seen.set(el, mark);
      if (whole) return;
      const old = was.get(el);
      if (!old) return void found.push(mark.area);
      // Another order or another isolation changes how things blend, not only where they are.
      if (old.at < last || old.context !== mark.context) whole = true;
      last = old.at;
      for (let i = 0; i < mark.looks.length; i++)
        if (old.looks[i] !== mark.looks[i]) {
          found.push(old.area, mark.area);
          break;
        }
    });
    this.#seen = seen;
    this.#whole = false;
    const s = viewport.dpr;
    const everything: Clip[] = [[0, 0, this.width, this.height]];
    if (whole) return everything;
    for (const [el, mark] of was) if (!seen.has(el)) found.push(mark.area);
    const out: Clip[] = [];
    for (const f of found) {
      let r: Clip = [
        Math.floor(Math.max(f[0], page[0]) * s),
        Math.floor(Math.max(f[1], page[1]) * s),
        Math.ceil(Math.min(f[2], page[2]) * s),
        Math.ceil(Math.min(f[3], page[3]) * s),
      ];
      if (r[2] <= r[0] || r[3] <= r[1]) continue;
      for (let i = 0; i < out.length; i++) {
        const o = out[i];
        if (r[0] > o[2] || r[2] < o[0] || r[1] > o[3] || r[3] < o[1]) continue;
        r = [
          Math.min(r[0], o[0]),
          Math.min(r[1], o[1]),
          Math.max(r[2], o[2]),
          Math.max(r[3], o[3]),
        ];
        out.splice(i, 1);
        i = -1;
      }
      out.push(r);
    }
    return out;
  }

  /** Paints a stacking context: itself, then by z-index, then tree order. */
  #context(b: Box): void {
    const later: { z: number; n: number; box: Box }[] = [];
    this.#add(b);
    this.#flow(b, later);
    later.sort((p, q) => p.z - q.z || p.n - q.n);
    for (const { box } of later) {
      if (!isolates(box)) {
        this.#add(box);
        continue;
      }
      const g = this.#group;
      this.#group = ++this.#groups;
      this.#context(box);
      this.#group = g;
    }
  }

  #flow(b: Box, later: { z: number; n: number; box: Box }[]): void {
    for (const k of b.all) {
      if (k.el && this.topLayer.includes(k.el)) continue;
      const positioned = k.position !== 'static';
      if (positioned || isolates(k)) {
        const z = k.p['z-index'];
        later.push({ z: z === undefined || z === 'auto' ? 0 : Number(z), n: later.length, box: k });
        // Without a z-index its positioned descendants join this context, in tree order.
        if (!isolates(k)) this.#flow2(k, later);
        continue;
      }
      this.#add(k);
      this.#flow(k, later);
    }
  }
  /** The descendants of a positioned box that is no context of its own paint right after it. */
  #flow2(b: Box, later: { z: number; n: number; box: Box }[]): void {
    for (const k of b.all) {
      if (k.el && this.topLayer.includes(k.el)) continue;
      const z = k.p['z-index'];
      later.push({
        z: k.position !== 'static' && z !== undefined && z !== 'auto' ? Number(z) : 0,
        n: later.length,
        box: k,
      });
      if (!isolates(k)) this.#flow2(k, later);
    }
  }

  #add(box: Box): void {
    this.order.push(box);
    this.#steps.push({ box, group: this.#group });
  }

  #self(b: Box, within: Clip): void {
    const p = b.p;
    if (p['visibility'] === 'hidden') return;
    const clip = meet(clips.get(b)!, within);
    if (clip[0] >= clip[2] || clip[1] >= clip[3]) return;
    const rect: Clip = [b.ax, b.ay, b.ax + b.w, b.ay + b.h];
    if (p['background'] && b.el?.localName !== 'body')
      this.#fill(rect, b, p['background'], clip, p['background-attachment'] === 'fixed');
    if (b.bor[0]) this.#frame(rect, b.bor[0], 0, p['border'], p['color'], clip);
    const t = b.el?.tiles as TilePaint | null;
    if (t) this.#tiles(t, b, clip);
    if (b.el && this.foreign?.(b.el, b.ax, b.ay, b.w, b.h, clip) && !this.sink)
      this.#cover(rect, clip);
    if (p['outline'] && p['outline'] !== 'none') {
      const [w] = split(p['outline'], ' ');
      const width = px(w);
      if (width)
        this.#frame(rect, width, width + px(p['outline-offset']), p['outline'], p['color'], clip);
    }
  }

  #cover(rect: Clip, clip: Clip): void {
    const [x0, y0, x1, y1] = this.#device(rect, clip);
    for (let y = y0; y < y1; y++)
      this.#paper.fill(this.#group, y * this.width + x0, y * this.width + x1);
  }

  #device(r: Clip, c: Clip): Clip {
    const s = viewport.dpr;
    const at = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v * s)));
    return [
      at(Math.max(r[0], c[0]), this.width),
      at(Math.max(r[1], c[1]), this.height),
      at(Math.min(r[2], c[2]), this.width),
      at(Math.min(r[3], c[3]), this.height),
    ];
  }

  #fill(rect: Clip, b: Box, bg: string, clip: Clip, fixed: boolean): void {
    if (bg === 'none' || bg === 'transparent') return;
    const s = viewport.dpr;
    const [x0, y0, x1, y1] = this.#device(rect, clip);
    if (x1 <= x0 || y1 <= y0) return;
    let from: Colour | null;
    let to: Colour | null;
    if (bg.startsWith('linear-gradient(')) {
      const parts = split(bg.slice(16, -1), ',');
      from = colour(parts[1]);
      to = colour(parts[2]);
    } else from = to = colour(bg, b.p['color']);
    if (!from || !to || from.rgba[3] === 0) return;
    const top = fixed ? 0 : rect[1] * s;
    const span = fixed ? this.height : (rect[3] - rect[1]) * s;
    const shape =
      b.p['clip-path'] && b.p['clip-path'] !== 'none' ? polygon(b, b.p['clip-path'], s) : null;
    const radius = Math.min(
      px(b.p['border-radius'], b.w) * s,
      ((rect[2] - rect[0]) * s) / 2,
      ((rect[3] - rect[1]) * s) / 2,
    );
    const { pixels, width: W } = this;
    const words = new Uint32Array(pixels.buffer);
    const plain = !shape && !(radius > 0);
    const { sink } = this;
    if (sink && plain) return sink.fill(b.el, [x0, y0, x1, y1], top, span, from, to);
    // Rows of an outline that are alike go to the sink as one rectangle.
    let open: Clip[] = [];
    const flush = (now: Clip[]) => {
      const same =
        now.length === open.length &&
        now.every((n, i) => n[0] === open[i][0] && n[2] === open[i][2]);
      if (same) for (const o of open) o[3]++;
      else {
        for (const o of open) sink!.fill(b.el, o, top, span, from!, to!);
        open = now;
      }
    };
    // A plain gradient is the same column of colours for as long as its box is as high.
    const ramp = this.#ramp(bg, from, to, span);
    if (ramp && plain) {
      const at = y0 - top;
      if (Number.isInteger(at)) {
        kernels.lay(
          words,
          this.#paper,
          ramp.subarray(at, at + y1 - y0),
          Float64Array.of(W, x0, y0, x1, y1, this.#group),
        );
        return;
      }
    }
    const rows = plain ? new Uint32Array(y1 - y0) : null;
    for (let y = y0; y < y1; y++) {
      const word = ramp?.[y - top] ?? shadeAt(from, to, (y + 0.5 - top) / span);
      if (rows) {
        rows[y - y0] = word;
        continue;
      }
      const spans = shape ? shape(y + 0.5) : [x0, x1];
      const row: Clip[] = [];
      for (let i = 0; i + 1 < spans.length; i += 2) {
        let a = Math.max(x0, Math.round(spans[i]));
        let z = Math.min(x1, Math.round(spans[i + 1]));
        if (radius > 0) {
          const dy = Math.max(radius - (y + 0.5 - rect[1] * s), y + 0.5 - (rect[3] * s - radius));
          if (dy > 0) {
            const cut = radius - Math.sqrt(Math.max(0, radius * radius - dy * dy));
            a = Math.max(a, Math.round(rect[0] * s + cut));
            z = Math.min(z, Math.round(rect[2] * s - cut));
          }
        }
        if (z <= a) continue;
        if (sink) {
          row.push([a, y, z, y + 1]);
          continue;
        }
        words.fill(word, y * W + a, y * W + z);
        this.#paper.fill(this.#group, y * W + a, y * W + z);
      }
      if (sink) flush(row);
    }
    if (sink) return flush([]);
    if (rows)
      kernels.lay(words, this.#paper, rows, Float64Array.of(W, x0, y0, x1, y1, this.#group));
  }

  #ramps = new Map<string, Uint32Array>();
  /** A gradient's colour on every row of a box, or null when its rows are not whole pixels. */
  #ramp(bg: string, from: Colour, to: Colour, span: number): Uint32Array | null {
    if (!Number.isInteger(span) || span <= 0) return null;
    const key = `${span}|${from.rgba.join()}|${to.rgba.join()}|${bg}`;
    let ramp = this.#ramps.get(key);
    if (ramp) return ramp;
    if (this.#ramps.size >= MAX_RAMPS) this.#ramps.clear();
    ramp = new Uint32Array(span);
    for (let y = 0; y < span; y++) ramp[y] = shadeAt(from, to, (y + 0.5) / span);
    this.#ramps.set(key, ramp);
    return ramp;
  }

  #frame(
    r: Clip,
    w: number,
    out: number,
    spec: string,
    current: string | undefined,
    clip: Clip,
  ): void {
    const c = colour(split(spec, ' ')[2], current);
    if (!c || !c.rgba[3]) return;
    const dotted = spec.includes('dotted');
    const [x0, y0, x1, y1] = [r[0] - out, r[1] - out, r[2] + out, r[3] + out];
    const bar = (a: number, b: number, e: number, f: number) => {
      const [i0, j0, i1, j1] = this.#device([a, b, e, f], clip);
      if (this.sink) {
        if (i1 > i0 && j1 > j0) this.sink.fill(null, [i0, j0, i1, j1], j0, j1 - j0, c, c);
        return;
      }
      for (let y = j0; y < j1; y++)
        for (let x = i0; x < i1; x++) {
          const o = (y * this.width + x) * 4;
          this.pixels[o] = c.rgba[0];
          this.pixels[o + 1] = c.rgba[1];
          this.pixels[o + 2] = c.rgba[2];
        }
    };
    if (!dotted) {
      bar(x0, y0, x1, y0 + w);
      bar(x0, y1 - w, x1, y1);
      bar(x0, y0 + w, x0 + w, y1 - w);
      bar(x1 - w, y0 + w, x1, y1 - w);
      return;
    }
    for (let x = x0; x < x1; x += 2 * w) {
      bar(x, y0, x + w, y0 + w);
      bar(x, y1 - w, x + w, y1);
    }
    for (let y = y0; y < y1; y += 2 * w) {
      bar(x0, y, x0 + w, y + w);
      bar(x1 - w, y, x1, y + w);
    }
  }

  #backdrop(d: Clip): void {
    const u = Math.max(1, Math.round(this.unit * viewport.dpr));
    kernels.veil(this.pixels, Float64Array.of(this.width, d[0], d[1], d[2], d[3], u));
  }
  /** One tile in CSS pixels on the root plane. */
  unit = 3;

  #tiles(t: TilePaint, b: Box, clip: Clip): void {
    const { bitmap, geo, colors } = t;
    const { width: bw, height: bh } = bitmap;
    if (!bw || !bh) return;
    const d = geo.device;
    const ox = Math.round(b.ax * viewport.dpr);
    const oy = Math.round(b.ay * viewport.dpr);
    const c0 = this.#device(clip, clip);
    const { pixels, width: W } = this;
    const paper = this.#paper;
    const g = this.#group;
    const screen = b.cs.vars['--rl-ink-blend'] === 'screen';
    // Hovering lifts tiles, so their shadow slides away; pressing puts them flat on the plane.
    const hover = Number(b.cs.vars['--rl-hover'] ?? 0);
    const press = Number(b.cs.vars['--rl-press'] ?? 0);
    const u = px(b.cs.vars['--rl-u']) * viewport.dpr;
    const lx = ox + Math.round(hover * u * 0.12);
    const ly = oy + Math.round(hover * u * 0.25);
    if (this.sink) {
      if (c0[0] >= c0[2] || c0[1] >= c0[3]) return;
      return this.sink.tiles(b.el!, {
        tiles: t,
        lit: arrived(t),
        clip: c0,
        x: ox,
        y: oy,
        lift: [lx - ox, ly - oy],
        sink: Math.round(press * viewport.dpr),
        strength: 1 - press * 0.75,
        screen,
      });
    }
    const s = spriteOf(t, t.settled);
    const m = s.margin;
    const strength = (1 - press * 0.75) / 255;
    if (t.settled && s.shadow) {
      const [sr, sg, sb] = colour(colors.shadow)!.rgba;
      const x0 = Math.max(c0[0], lx - m);
      const x1 = Math.min(c0[2], lx - m + s.w);
      const y0 = Math.max(c0[1], ly - m);
      const y1 = Math.min(c0[3], ly - m + s.h);
      if (x1 > x0 && y1 > y0)
        kernels.shade(
          pixels,
          paper,
          s.shadow,
          Float64Array.of(W, x0, y0, x1, y1, s.w, lx - m, ly - m, g, strength, sr, sg, sb),
        );
    }

    const inks = [colour(colors.ink)!.rgba, colour(colors.quiet)!.rgba];
    const sink = Math.round(press * viewport.dpr);
    if (c0[0] >= c0[2] || c0[1] >= c0[3]) return;
    if (ox >= c0[2] || oy + sink >= c0[3] || ox + bw * d <= c0[0] || oy + sink + bh * d <= c0[1])
      return;
    const lit = arrived(t);
    kernels.ink(
      pixels,
      paper,
      lit,
      s.tile,
      Float64Array.of(
        W,
        c0[0],
        c0[1],
        c0[2],
        c0[3],
        bw,
        bh,
        d,
        ox,
        oy + sink,
        g,
        screen ? 1 : 0,
        inks[0][0],
        inks[0][1],
        inks[0][2],
        inks[1][0],
        inks[1][1],
        inks[1][2],
      ),
    );
  }
}

/** The tiles that have arrived: all of them, once a reveal is over. */
function arrived(t: TilePaint): Uint8Array {
  const { width: w, height: h, data } = t.bitmap;
  if (t.progress >= 1) return data as Uint8Array;
  return (data as Uint8Array).map((v, i) => {
    const at = revealOrder(i % w, Math.floor(i / w), w, h, t.direction);
    return v && revealScale(t.progress, at) >= 0.5 ? v : 0;
  });
}

function isolates(b: Box): boolean {
  const p = b.p;
  const z = p['z-index'];
  return (
    b.position === 'fixed' ||
    (z !== undefined && z !== 'auto' && b.position !== 'static') ||
    (p['translate'] !== undefined && p['translate'] !== 'none') ||
    (p['mix-blend-mode'] !== undefined && p['mix-blend-mode'] !== 'normal')
  );
}

/** Where each box may paint: every scrolling or clipping ancestor it is laid out in. */
const clips = new WeakMap<Box, Clip>();
export const clipOf = (b: Box): Clip => clips.get(b) ?? [0, 0, 0, 0];
function clipTree(b: Box, clip: Clip, root: Box, holder: Clip = clip, page: Clip = clip): void {
  clips.set(b, clip);
  let inner = clip;
  if ((b.clipX || b.clipY) && b.el?.localName !== 'html' && b.el?.localName !== 'body') {
    inner = [
      b.clipX ? Math.max(clip[0], b.ax + b.bor[3]) : clip[0],
      b.clipY ? Math.max(clip[1], b.ay + b.bor[0]) : clip[1],
      b.clipX ? Math.min(clip[2], b.ax + b.w - b.bor[1]) : clip[2],
      b.clipY ? Math.min(clip[3], b.ay + b.h - b.bor[2]) : clip[3],
    ];
  }
  const holds = b.position !== 'static' || b === root;
  const held = holds ? inner : holder;
  for (const k of b.kids) clipTree(k, inner, root, held, page);
  for (const k of b.abs) clipTree(k, k.position === 'fixed' ? page : held, root, held, page);
}

/**
 * The spans of a polygon() on a device row, from its even-odd crossings. They
 * are kept per shape, so that moving a window does not cut its paper again.
 */
const outlines = new Map<string, number[][]>();
const MAX_OUTLINES = 200;
function polygon(b: Box, spec: string, s: number): ((y: number) => number[]) | null {
  if (!spec.startsWith('polygon(')) return null;
  const left = b.ax * s;
  const top = Math.floor(b.ay * s);
  const key = `${b.w}|${b.h}|${s}|${left - Math.floor(left)}|${b.ay * s - top}|${spec}`;
  let rows = outlines.get(key);
  if (!rows) {
    if (outlines.size >= MAX_OUTLINES) outlines.clear();
    outlines.set(key, (rows = []));
    const down = b.ay * s - top;
    const across = left - Math.floor(left);
    const pts = split(spec.slice(8, -1), ',').map((p) => {
      const [x, y] = split(p, ' ');
      return [across + (length(x)?.at(b.w) ?? 0) * s, down + (length(y)?.at(b.h) ?? 0) * s];
    });
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      const [lo, hi] = ay < by ? [ay, by] : [by, ay];
      for (let y = Math.max(0, Math.floor(lo - 0.5) + 1); y + 0.5 <= hi; y++)
        (rows[y] ??= []).push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
    }
    for (let y = 0; y < rows.length; y++) rows[y] = (rows[y] ?? []).sort((p, q) => p - q);
  }
  const from = Math.floor(left);
  return (y) => (rows[Math.floor(y) - top] ?? []).map((x) => x + from);
}
