import { FONT_METRICS, PATTERNS } from '../core/constants';
import { clipToShape } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { Bitmap } from '../core/raster';
import { CarouselDrawing, DragSample, StageWindow } from './models';
import { PictureName } from './types';

const GAP = 4;
const SMALL_WIDTH = 22;
const MEDIUM_SHARE = 0.3;
const RADIUS = 6;
const MIN_WINDOW = 2;
/** Past either end a drag moves the carousel a third as far: it stretches rather than moves. */
const OVERSCROLL_RESISTANCE = 3;
/** How far ahead a fling's velocity carries the carousel before it settles, in ms of travel. */
const FLING_MS = 180;
/** How far past either end a sideways scroll may pull, in items. */
const WHEEL_OVERSCROLL = 0.2;
const TITLE_LABEL = { left: 5, bottom: 19, height: 14, padding: 6, radius: 4 } as const;
/** The title only rides on a window at least this share of the large one. */
const TITLE_MIN_SHARE = 0.7;

export const clampIndex = (index: number, count: number): number =>
  Math.max(0, Math.min(count - 1, index));

export const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** The three resting places on a stage `width` wide, plus a vanishing point either side. */
export function restingSlots(width: number): StageWindow[] {
  const medium = Math.round((width - 2 * GAP - SMALL_WIDTH) * MEDIUM_SHARE);
  const large = width - 2 * GAP - medium - SMALL_WIDTH;
  return [
    { x: -GAP, width: 0 },
    { x: 0, width: large },
    { x: large + GAP, width: medium },
    { x: large + medium + 2 * GAP, width: SMALL_WIDTH },
    { x: width + GAP, width: 0 },
  ];
}

/** Each item's window at `offset` items along, between the resting slots, or null when out of view. */
export function itemWindows(
  count: number,
  slots: readonly StageWindow[],
  offset: number,
): (StageWindow | null)[] {
  return Array.from({ length: count }, (_, i) => {
    const k = i - offset + 1;
    if (k <= 0 || k >= slots.length - 1) return null;
    const f = Math.floor(k);
    const t = k - f;
    const a = slots[f];
    const b = slots[f + 1];
    const x = Math.round(a.x + (b.x - a.x) * t);
    const width = Math.round(a.width + (b.width - a.width) * t);
    return width >= MIN_WINDOW ? { x, width } : null;
  });
}

/** Items moved per pixel of drag or scroll: one item per large window and gap. */
export const itemsPerPixel = (largeWidth: number): number => 1 / (largeWidth + GAP);

/** The offset a drag reaches, damped past either end. */
export function dragOffset(offset: number, count: number): number {
  if (offset < 0) return offset / OVERSCROLL_RESISTANCE;
  if (offset > count - 1) return count - 1 + (offset - count + 1) / OVERSCROLL_RESISTANCE;
  return offset;
}

/** The offset a sideways scroll reaches, held a little past either end. */
export const wheelOffset = (offset: number, count: number): number =>
  Math.max(-WHEEL_OVERSCROLL, Math.min(count - 1 + WHEEL_OVERSCROLL, offset));

/** The item a released drag settles on, carried on by its velocity. */
export function flingTarget(samples: readonly DragSample[], offset: number): number {
  const first = samples[0];
  const last = samples[samples.length - 1];
  const velocity =
    last.time > first.time ? (last.offset - first.offset) / (last.time - first.time) : 0;
  return Math.round(offset + velocity * FLING_MS);
}

/** The window an item shows through: its picture stays centred and a rounded frame closes over it. */
function itemWindow(d: CarouselDrawing, i: number, { width }: StageWindow): Bitmap {
  const { height, largeWidth } = d;
  const r = Math.min(RADIUS, Math.floor(width / 2));
  const picture = new Bitmap(width, height);
  picture.blit(d.pictures[i], Math.round((width - largeWidth) / 2), 0, 'copy');
  const win = clipToShape(picture, new Bitmap(width, height).fillRound(0, 0, width, height, r));
  win.frameRound(0, 0, width, height, r, 1);
  const title = d.items[i].title;
  const titleWidth = measureText(title);
  const label = TITLE_LABEL;
  if (
    width >= titleWidth + 2 * (label.left + label.padding) &&
    width > largeWidth * TITLE_MIN_SHARE
  ) {
    const y = height - label.bottom;
    const w = titleWidth + 2 * label.padding;
    win.fillRound(label.left, y, w, label.height, label.radius, 0);
    win.frameRound(label.left, y, w, label.height, label.radius, 1);
    drawText(
      win,
      title,
      label.left + label.padding,
      y + Math.round((label.height - FONT_METRICS.ascent) / 2),
    );
  }
  if (d.focusRing === i) {
    win.frameRound(2, 2, width - 4, height - 4, Math.max(0, r - 2), 1);
    win.frameRound(3, 3, width - 6, height - 6, Math.max(0, r - 3), 1, 0);
  }
  return win;
}

/** The stage: each item in view drawn through its window. */
export function carouselBitmap(d: CarouselDrawing): Bitmap {
  const b = new Bitmap(d.width, d.height);
  d.windows.forEach((slot, i) => {
    if (slot) b.blit(itemWindow(d, i, slot), slot.x, 0, 'copy');
  });
  return b;
}

/** A seeded random number generator, so a scene draws the same every time. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

type Painter = (b: Bitmap, w: number, h: number, rand: () => number) => void;

function paintDunes(b: Bitmap, w: number, h: number): void {
  b.disc(w * 0.72, h * 0.3, Math.min(w, h) * 0.13);
  const layers = [
    { base: 0.55, amp: 0.08, f: 1.3, pattern: PATTERNS.light },
    { base: 0.68, amp: 0.1, f: 0.9, pattern: PATTERNS.gray },
    { base: 0.82, amp: 0.07, f: 1.7, pattern: PATTERNS.dark },
  ];
  for (const l of layers) {
    for (let x = 0; x < w; x++) {
      const top = Math.round(
        h * (l.base + l.amp * Math.sin((x / w) * Math.PI * 2 * l.f + l.base * 9)),
      );
      for (let y = top; y < h; y++) b.set(x, y, 0);
      b.fillPattern(x, top, 1, h - top, l.pattern);
      b.set(x, top);
    }
  }
}

function paintMoon(b: Bitmap, w: number, h: number, rand: () => number): void {
  b.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 60; i++)
    b.set(Math.floor(rand() * w), Math.floor(rand() * h * 0.8), 0);
  const r = Math.min(w, h) * 0.26;
  const cx = w * 0.5;
  const cy = h * 0.45;
  b.disc(cx, cy, r, 0);
  b.disc(cx + r * 0.45, cy - r * 0.2, r * 0.92, 1);
  for (let i = 0; i < 4; i++) {
    const a = rand() * Math.PI * 2;
    const d = r * (0.4 + rand() * 0.3);
    const px = cx - r * 0.45 + Math.cos(a) * d * 0.5;
    const py = cy + Math.sin(a) * d;
    if (b.get(Math.round(px), Math.round(py)) === 0) b.ring(px, py, 2.5, 1.2);
  }
  b.fillRect(0, Math.round(h * 0.86), w, 1, 0);
}

function paintWaves(b: Bitmap, w: number, h: number, rand: () => number): void {
  for (let row = 0; row < h; row += 5) {
    const amp = 1 + (row / h) * 2.5;
    const phase = rand() * 6;
    for (let x = 0; x < w; x++) {
      const y = Math.round(row + Math.sin(x / (3 + row / 14) + phase) * amp);
      b.set(x, y);
      if (row > h * 0.5) b.set(x, y + 1);
    }
  }
  b.fillRect(0, 0, w, Math.round(h * 0.28), 0);
  b.disc(w * 0.28, h * 0.16, Math.min(w, h) * 0.09);
}

function paintCity(b: Bitmap, w: number, h: number, rand: () => number): void {
  const ground = Math.round(h * 0.9);
  for (let x = -2; x < w;) {
    const bw = 10 + Math.floor(rand() * 18);
    const bh = Math.round(h * (0.25 + rand() * 0.5));
    const top = ground - bh;
    b.fillRect(x, top, bw - 2, bh);
    for (let wy = top + 3; wy < ground - 3; wy += 4) {
      for (let wx = x + 2; wx < x + bw - 4; wx += 3) if (rand() > 0.35) b.set(wx, wy, 0);
    }
    x += bw;
  }
  b.fillRect(0, ground, w, h - ground);
  b.fillPattern(0, ground + 1, w, h - ground - 1, PATTERNS.gray);
  b.disc(w * 0.82, h * 0.16, Math.min(w, h) * 0.07);
}

/** A floor in perspective, running to a horizon: the plane itself. */
function paintGrid(b: Bitmap, w: number, h: number): void {
  const horizon = Math.round(h * 0.42);
  const vx = w / 2;
  for (let i = -12; i <= 12; i++) b.line(vx + i * 4, horizon, vx + i * w * 0.18, h);
  let y = h;
  let step = h * 0.18;
  while (y > horizon + 1) {
    b.hline(0, Math.round(y), w);
    y -= step;
    step *= 0.7;
  }
  b.hline(0, horizon, w);
  b.fillPattern(0, 0, w, horizon, PATTERNS.dust);
  b.disc(vx, horizon - h * 0.12, Math.min(w, h) * 0.11);
  b.fillRect(0, horizon - Math.round(h * 0.12), w, 1, 0);
}

function paintBloom(b: Bitmap, w: number, h: number): void {
  const cx = w / 2;
  const cy = h * 0.42;
  const r = Math.min(w, h) * 0.3;
  const petal = (i: number) => (i / 8) * Math.PI * 2;
  for (let i = 0; i < 8; i++)
    b.disc(cx + Math.cos(petal(i)) * r * 0.55, cy + Math.sin(petal(i)) * r * 0.55, r * 0.42);
  for (let i = 0; i < 8; i++)
    b.disc(cx + Math.cos(petal(i)) * r * 0.55, cy + Math.sin(petal(i)) * r * 0.55, r * 0.3, 0);
  b.disc(cx, cy, r * 0.28);
  b.fillPattern(
    Math.round(cx - r * 0.2),
    Math.round(cy - r * 0.2),
    Math.round(r * 0.4),
    Math.round(r * 0.4),
    PATTERNS.gray,
  );
  b.vline(Math.round(cx), Math.round(cy + r), h);
  b.fillPattern(0, Math.round(h * 0.88), w, h, PATTERNS.dark);
}

const PAINTERS: Record<PictureName, Painter> = {
  dunes: paintDunes,
  moon: paintMoon,
  waves: paintWaves,
  city: paintCity,
  grid: paintGrid,
  bloom: paintBloom,
};

/**
 * A small one-bit scene for carousels and empty states, drawn from code so
 * it scales to any size and carries no outside artwork.
 */
export function picture(name: PictureName, w: number, h: number): Bitmap {
  const b = new Bitmap(w, h);
  PAINTERS[name](b, w, h, seeded(name.length * 977 + w * 31 + h));
  return b;
}
