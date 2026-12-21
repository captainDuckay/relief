import { TIER_THRESHOLDS } from './constants';
import {
  CanvasLayout,
  CanvasStrip,
  ClientBox,
  ClientPoint,
  DeviceRect,
  GaussianKernel,
  LitBounds,
  PixelBox,
  PixelPoint,
  PixelSize,
  TileGeometry,
} from './models';
import type { Bitmap } from './raster';
import { RevealDirection, Tier } from './types';

/**
 * Where a pointer falls on a bitmap, in bitmap pixels, given the box its
 * tiles are drawn in. Measure the drawn box rather than assume a tile size:
 * a tile is snapped to whole device pixels, so at a fractional device pixel
 * ratio it is not the nominal pitch.
 */
export function pointerToPixel(point: ClientPoint, box: ClientBox, size: PixelSize): PixelPoint {
  return {
    x: ((point.clientX - box.left) / box.width) * size.width,
    y: ((point.clientY - box.top) / box.height) * size.height,
  };
}

/** The viewport point at a bitmap position: the inverse of {@link pointerToPixel}. */
export function pixelToPointer(pixel: PixelPoint, box: ClientBox, size: PixelSize): ClientPoint {
  return {
    clientX: box.left + (pixel.x / size.width) * box.width,
    clientY: box.top + (pixel.y / size.height) * box.height,
  };
}

/** One tile in viewport CSS pixels, as drawn in a box. */
export function drawnTileSize(box: ClientBox, size: PixelSize): number {
  return box.width / size.width;
}

/** How many whole tiles fit in a box of CSS pixels. */
export function tilesThatFit(width: number, height: number, cssTile: number): [number, number] {
  return [Math.floor(width / cssTile), Math.floor(height / cssTile)];
}

/** Small radii are drawn by hand so they read as deliberate steps, not as a blurry circle. */
const HAND_DRAWN_CORNERS: Readonly<Record<number, readonly number[]>> = {
  1: [1],
  2: [1],
  3: [2, 1],
};

/** How far each row of a round corner is pulled in, from the outermost row inwards. */
export function cornerInsets(r: number): number[] {
  if (r <= 0) return [];
  const handDrawn = HAND_DRAWN_CORNERS[r];
  if (handDrawn) return [...handDrawn];
  const out: number[] = [];
  for (let i = 0; i < r; i++) {
    const dy = r - i - 0.5;
    const inset = Math.round(r - Math.sqrt(r * r - dy * dy));
    if (inset <= 0) break;
    out.push(inset);
  }
  return out;
}

/** Integer magnification ("fat bits"); a factor of 1 or less returns the bitmap itself. */
export function magnify(bitmap: Bitmap, factor: number): Bitmap {
  return factor > 1 ? bitmap.scale(factor) : bitmap;
}

/**
 * The index `step` places along from `index` among `count`, wrapping round
 * at either end: how focus roves through a row of controls.
 */
export function wrappedIndex(index: number, step: number, count: number): number {
  return (((index + step) % count) + count) % count;
}

/** Space and Enter press a control from the keyboard. */
export function isActivationKey(key: string): boolean {
  return key === ' ' || key === 'Enter';
}

export function tierFor(device: number): Tier {
  if (device >= TIER_THRESHOLDS.monument) return 'monument';
  if (device >= TIER_THRESHOLDS.relief) return 'relief';
  if (device >= TIER_THRESHOLDS.grid) return 'grid';
  return 'flat';
}

interface TierStyle {
  /** Gap between tiles as a share of the tile. */
  readonly gapShare: number;
  readonly minGap: number;
  /** Corner radius as a share of the tile. */
  readonly radiusShare: number;
}

const TIER_STYLES: Readonly<Record<Tier, TierStyle>> = {
  flat: { gapShare: 0, minGap: 0, radiusShare: 0 },
  grid: { gapShare: 0, minGap: 1, radiusShare: 0 },
  relief: { gapShare: 0.12, minGap: 1, radiusShare: 0.12 },
  monument: { gapShare: 0.11, minGap: 2, radiusShare: 0.16 },
};

const CONTACT_SHADOW = {
  blurShare: 0.55,
  // A flat tier has no gaps, so its shadow behaves like a soft drop shadow
  // under the whole shape. It needs a little more spread to read at all.
  flatBlurShare: 0.9,
  minBlurPx: 1.5,
  offsetXShare: 0.1,
  offsetYShare: 0.32,
} as const;

// Measured from the wallpaper: under a raised block the plane is about 5%
// darker at the edge and back to itself one to one and a half tiles away,
// the shadow thrown down and a little to the right.
const CAST_SHADOW = {
  blurShare: 1.1,
  minBlurPx: 2,
  offsetXShare: 0.15,
  offsetYShare: 0.6,
} as const;

/** How far past its blur radius a canvas shadow still visibly reaches. */
const SHADOW_REACH_PER_BLUR = 1.25;
const SHADOW_MARGIN_SLACK_PX = 2;

function shadowReach(blur: number, x: number, y: number): number {
  return blur * SHADOW_REACH_PER_BLUR + Math.max(Math.abs(x), Math.abs(y));
}

/**
 * The look of a tile at a pitch. A tile must land on whole device pixels or
 * the grid shimmers, so the pitch is snapped to the device grid first, and
 * the gap, corner, bevel and shadow are chosen by how many device pixels it
 * gets.
 */
export function tileGeometry(pitch: number, deviceScale: number, elevation = 1): TileGeometry {
  const device = Math.max(1, Math.round(pitch * deviceScale));
  const tier = tierFor(device);
  const style = TIER_STYLES[tier];
  const gap = Math.max(style.minGap, Math.round(device * style.gapShare));
  const radius = device * style.radiusShare;
  const blurShare = tier === 'flat' ? CONTACT_SHADOW.flatBlurShare : CONTACT_SHADOW.blurShare;
  const shadowBlur = Math.max(CONTACT_SHADOW.minBlurPx, device * blurShare) * elevation;
  const shadowX = device * CONTACT_SHADOW.offsetXShare * elevation;
  const shadowY = device * CONTACT_SHADOW.offsetYShare * elevation;
  const castBlur = Math.max(CAST_SHADOW.minBlurPx, device * CAST_SHADOW.blurShare) * elevation;
  const castX = device * CAST_SHADOW.offsetXShare * elevation;
  const castY = device * CAST_SHADOW.offsetYShare * elevation;
  const margin =
    Math.ceil(
      Math.max(shadowReach(shadowBlur, shadowX, shadowY), shadowReach(castBlur, castX, castY)),
    ) + SHADOW_MARGIN_SLACK_PX;
  return {
    device,
    deviceScale,
    cssTile: device / deviceScale,
    tier,
    gap,
    radius,
    shadowBlur,
    shadowX,
    shadowY,
    castBlur,
    castX,
    castY,
    margin,
  };
}

/** Canvas side in device pixels for a run of tiles, margin included. */
export function paintedLength(tiles: number, geo: TileGeometry): number {
  return tiles * geo.device + 2 * geo.margin;
}

/** A stable hash in [0, 1], so the same tile always arrives at the same moment. */
function scatterOrder(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const REVEAL_ORDERS: Readonly<
  Record<RevealDirection, (x: number, y: number, w: number, h: number) => number>
> = {
  none: () => 0,
  right: (x, _y, w) => x / Math.max(1, w - 1),
  left: (x, _y, w) => 1 - x / Math.max(1, w - 1),
  down: (_x, y, _w, h) => y / Math.max(1, h - 1),
  up: (_x, y, _w, h) => 1 - y / Math.max(1, h - 1),
  diagonal: (x, y, w, h) => (x / Math.max(1, w - 1) + y / Math.max(1, h - 1)) / 2,
  scatter: (x, y) => scatterOrder(x, y),
};

/** When a tile starts to arrive, from 0 (first) to 1 (last). */
export function revealOrder(
  x: number,
  y: number,
  w: number,
  h: number,
  direction: RevealDirection,
): number {
  return REVEAL_ORDERS[direction](x, y, w, h);
}

/** Share of the reveal over which tile start times are spread; each tile takes the rest. */
const REVEAL_STAGGER = 0.62;
const SETTLE_OVERSHOOT = 1.4;

/** Ease-out with a small overshoot, so arriving tiles settle into place. */
function settle(t: number): number {
  const c3 = SETTLE_OVERSHOOT + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + SETTLE_OVERSHOOT * Math.pow(t - 1, 2);
}

/** How large a tile is drawn, as a share of its full size, at a point of the reveal; 0 hides it. */
export function revealScale(progress: number, order: number): number {
  const local = Math.min(
    1,
    Math.max(0, (progress - order * REVEAL_STAGGER) / (1 - REVEAL_STAGGER)),
  );
  return local <= 0 ? 0 : settle(local);
}

/**
 * The tiles that differ between two bitmaps of the same size, gathered into
 * boxes. Rows at least `apart` rows apart become separate boxes, so a
 * readout at the top and a hand at the bottom are two small boxes, not one
 * big one.
 */
export function changedBoxes(previous: Bitmap, bitmap: Bitmap, apart: number): PixelBox[] {
  const { width: bw, height: bh, data } = bitmap;
  const old = previous.data;
  const boxes: PixelBox[] = [];
  let open: { x0: number; y0: number; x1: number; y1: number } | null = null;
  let quiet = 0;
  for (let y = 0; y < bh; y++) {
    const row = y * bw;
    let lo = bw;
    let hi = -1;
    for (let x = 0; x < bw; x++) {
      if (data[row + x] === old[row + x]) continue;
      if (x < lo) lo = x;
      hi = x;
    }
    if (hi < 0) {
      if (open && ++quiet >= apart) open = null;
      continue;
    }
    quiet = 0;
    if (!open) {
      open = { x0: lo, y0: y, x1: hi, y1: y };
      boxes.push(open);
    } else {
      open.x0 = Math.min(open.x0, lo);
      open.x1 = Math.max(open.x1, hi);
      open.y1 = y;
    }
  }
  return boxes;
}

/** Total tiles covered by a set of boxes. */
export function boxesArea(boxes: readonly PixelBox[]): number {
  return boxes.reduce((sum, b) => sum + (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1), 0);
}

const HEX_CHANNEL = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const SHORT_HEX = /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i;
const HEX_ALPHA = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const RGBA_CHANNELS =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+)(%)?)?\s*\)$/i;

/** Parses hex or rgb/rgba CSS colours into 8-bit RGB channels plus [0, 1] alpha. */
export function parseRgba(color: string): readonly [number, number, number, number] | undefined {
  const c = color.trim();
  const hexAlpha = HEX_ALPHA.exec(c);
  if (hexAlpha) {
    return [
      Number.parseInt(hexAlpha[1], 16),
      Number.parseInt(hexAlpha[2], 16),
      Number.parseInt(hexAlpha[3], 16),
      Number.parseInt(hexAlpha[4], 16) / 255,
    ];
  }
  const hex = HEX_CHANNEL.exec(c) ?? SHORT_HEX.exec(c)?.map((h, i) => (i ? h + h : h));
  if (hex) {
    return [
      Number.parseInt(hex[1], 16),
      Number.parseInt(hex[2], 16),
      Number.parseInt(hex[3], 16),
      1,
    ];
  }
  const rgba = RGBA_CHANNELS.exec(c);
  if (!rgba) return undefined;
  const rawAlpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
  const alpha = rgba[5] ? rawAlpha / 100 : rawAlpha;
  return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Math.min(1, Math.max(0, alpha))];
}

/**
 * Quiet ink: a neutral ink that keeps only `share` of its step away from the
 * plane. Multiplied ink steps towards white, screened ink towards black, so
 * the result is still a filter of the plane, just a lighter one. Colours it
 * cannot read are returned as they are.
 */
export function quietInk(ink: string, share: number, blend: string): string {
  const channels = parseRgba(ink);
  if (!channels || !Number.isFinite(share)) return ink;
  const keep = Math.min(1, Math.max(0, share));
  const neutral = blend.trim() === 'screen' ? 0 : 255;
  const hex = channels
    .slice(0, 3)
    .map((c) => Math.round(neutral + (c - neutral) * keep))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}

/** Tight bounding box and lit count of a bitmap in one scan, or null when empty. */
export function litBounds(bitmap: Bitmap): LitBounds | null {
  const { width: bw, height: bh, data } = bitmap;
  let x0 = bw;
  let y0 = bh;
  let x1 = -1;
  let y1 = -1;
  let litCount = 0;
  for (let y = 0; y < bh; y++) {
    const row = y * bw;
    let rowLo = bw;
    let rowHi = -1;
    for (let x = 0; x < bw; x++) {
      if (!data[row + x]) continue;
      litCount++;
      if (x < rowLo) rowLo = x;
      rowHi = x;
    }
    if (rowHi < 0) continue;
    if (y < y0) y0 = y;
    y1 = y;
    if (rowLo < x0) x0 = rowLo;
    if (rowHi > x1) x1 = rowHi;
  }
  return litCount > 0 ? { x0, y0, x1, y1, litCount } : null;
}

function isRowEmpty(data: Uint8Array, bw: number, y: number, x0: number, x1: number): boolean {
  const row = y * bw;
  for (let x = x0; x <= x1; x++) {
    if (data[row + x]) return false;
  }
  return true;
}

function isColEmpty(data: Uint8Array, bw: number, x: number, y0: number, y1: number): boolean {
  for (let y = y0; y <= y1; y++) {
    if (data[y * bw + x]) return false;
  }
  return true;
}

function isBlockEmpty(data: Uint8Array, bw: number, x0: number, y0: number, size: number): boolean {
  for (let dy = 0; dy < size; dy++) {
    const row = (y0 + dy) * bw + x0;
    for (let dx = 0; dx < size; dx++) {
      if (data[row + dx]) return false;
    }
  }
  return true;
}

function exactHollowHole(
  data: Uint8Array,
  bw: number,
  bounds: PixelBox,
  minWidth: number,
  minHeight: number,
): PixelBox | null {
  const spanW = bounds.x1 - bounds.x0 + 1;
  const heights = new Int32Array(spanW + 1);
  const stack = new Int32Array(spanW + 1);
  let bestArea = 0;
  let best: PixelBox | null = null;

  for (let y = bounds.y0; y <= bounds.y1; y++) {
    const row = y * bw + bounds.x0;
    for (let i = 0; i < spanW; i++) {
      heights[i] = data[row + i] === 0 ? heights[i] + 1 : 0;
    }
    let top = 0;
    for (let i = 0; i <= spanW; i++) {
      const h = i < spanW ? heights[i] : 0;
      while (top > 0 && heights[stack[top - 1]] > h) {
        const rectH = heights[stack[--top]];
        const left = top === 0 ? 0 : stack[top - 1] + 1;
        const rectW = i - left;
        if (rectW >= minWidth && rectH >= minHeight) {
          const area = rectW * rectH;
          if (area > bestArea) {
            bestArea = area;
            best = {
              x0: bounds.x0 + left,
              y0: y - rectH + 1,
              x1: bounds.x0 + i - 1,
              y1: y,
            };
          }
        }
      }
      stack[top++] = i;
    }
  }
  return best;
}

const COARSE_HOLE_STEP = 4;
const COARSE_HOLE_MIN_SPAN = 16;

/**
 * Largest completely unlit rectangle inside `bounds` that is at least
 * `minWidth × minHeight` tiles, or null when none exists. Used to split hollow
 * frames (cards, windows, dialogs, sheets) into disjoint edge strips so their
 * empty interiors allocate no canvas memory.
 */
export function hollowHole(
  bitmap: Bitmap,
  bounds: PixelBox,
  minWidth: number,
  minHeight: number,
): PixelBox | null {
  const { width: bw, data } = bitmap;
  const spanW = bounds.x1 - bounds.x0 + 1;
  const spanH = bounds.y1 - bounds.y0 + 1;
  if (spanW < minWidth || spanH < minHeight) return null;

  if (spanW < COARSE_HOLE_MIN_SPAN || spanH < COARSE_HOLE_MIN_SPAN) {
    return exactHollowHole(data, bw, bounds, minWidth, minHeight);
  }

  const step = COARSE_HOLE_STEP;
  const cw = Math.floor(spanW / step);
  const ch = Math.floor(spanH / step);
  const minCw = Math.max(1, Math.floor((minWidth - (step - 1) * 2) / step));
  const minCh = Math.max(1, Math.floor((minHeight - (step - 1) * 2) / step));
  const heights = new Int32Array(cw + 1);
  const stack = new Int32Array(cw + 1);
  let bestArea = 0;
  let bestCx0 = 0;
  let bestCy0 = 0;
  let bestCx1 = -1;
  let bestCy1 = -1;

  for (let cy = 0; cy < ch; cy++) {
    const by = bounds.y0 + cy * step;
    for (let cx = 0; cx < cw; cx++) {
      heights[cx] = isBlockEmpty(data, bw, bounds.x0 + cx * step, by, step) ? heights[cx] + 1 : 0;
    }
    let top = 0;
    for (let cx = 0; cx <= cw; cx++) {
      const h = cx < cw ? heights[cx] : 0;
      while (top > 0 && heights[stack[top - 1]] > h) {
        const rectH = heights[stack[--top]];
        const left = top === 0 ? 0 : stack[top - 1] + 1;
        const rectW = cx - left;
        if (rectW >= minCw && rectH >= minCh) {
          const area = rectW * rectH;
          if (area > bestArea) {
            bestArea = area;
            bestCx0 = left;
            bestCy0 = cy - rectH + 1;
            bestCx1 = cx - 1;
            bestCy1 = cy;
          }
        }
      }
      stack[top++] = cx;
    }
  }
  if (bestCx1 < bestCx0) return null;

  let x0 = bounds.x0 + bestCx0 * step;
  let y0 = bounds.y0 + bestCy0 * step;
  let x1 = bounds.x0 + (bestCx1 + 1) * step - 1;
  let y1 = bounds.y0 + (bestCy1 + 1) * step - 1;

  while (y0 > bounds.y0 && isRowEmpty(data, bw, y0 - 1, x0, x1)) y0--;
  while (y1 < bounds.y1 && isRowEmpty(data, bw, y1 + 1, x0, x1)) y1++;
  while (x0 > bounds.x0 && isColEmpty(data, bw, x0 - 1, y0, y1)) x0--;
  while (x1 < bounds.x1 && isColEmpty(data, bw, x1 + 1, y0, y1)) x1++;

  return x1 - x0 + 1 >= minWidth && y1 - y0 + 1 >= minHeight ? { x0, y0, x1, y1 } : null;
}

const MIN_HOLLOW_PIXELS = 128 * 128;
const HOLLOW_SPLIT_SAVINGS_RATIO = 0.65;
const MAX_HOLLOW_LIT_DENSITY = 0.65;
const MIN_HOLE_TILES_PAST_MARGIN = 4;
const MIN_CROP_SAVED_PIXELS = 16_384;
const CROP_SAVINGS_RATIO = 0.85;

const snapUp = (value: number, step: number): number => Math.ceil(value / step) * step;
const snapDown = (value: number, step: number): number => Math.floor(value / step) * step;
const rectArea = (r: DeviceRect): number => Math.max(0, r.w) * Math.max(0, r.h);

/**
 * Partitions a bitmap's ink and shadow canvases into either 0 strips (empty),
 * 1 pair (tight cropped when that saves meaningful memory, or full bitmap for
 * dynamic/small bitmaps), or up to 4 disjoint edge strips around an unlit
 * hollow interior. Strips never overlap so `mix-blend-mode` renders identically
 * to a single canvas.
 */
export function canvasStrips(
  bitmap: Bitmap,
  geo: TileGeometry,
  animating = false,
  crop = true,
): CanvasLayout {
  const tight = litBounds(bitmap);
  if (!tight) return { bounds: null, hole: null, strips: [] };

  const { device: d, margin: m, deviceScale } = geo;
  const inkPad = animating && geo.gap === 0 ? 1 : 0;

  const fullBounds: LitBounds = {
    x0: 0,
    y0: 0,
    x1: bitmap.width - 1,
    y1: bitmap.height - 1,
    litCount: tight.litCount,
  };
  let bounds = tight;
  if (!crop) {
    bounds = fullBounds;
  } else {
    const tightInkW = (tight.x1 - tight.x0 + 1) * d + 2 * inkPad;
    const tightInkH = (tight.y1 - tight.y0 + 1) * d + 2 * inkPad;
    const tightPx = tightInkW * tightInkH + (tightInkW + 2 * m) * (tightInkH + 2 * m);
    const fullInkW = bitmap.width * d + 2 * inkPad;
    const fullInkH = bitmap.height * d + 2 * inkPad;
    const fullPx = fullInkW * fullInkH + (fullInkW + 2 * m) * (fullInkH + 2 * m);
    if (fullPx - tightPx < MIN_CROP_SAVED_PIXELS || tightPx > fullPx * CROP_SAVINGS_RATIO) {
      bounds = fullBounds;
    }
  }

  const snap = Number.isInteger(deviceScale) ? deviceScale : 1;
  // Whole-CSS-pixel edges prevent Blink from snapping ink and shadow layers differently at integer DPRs.
  const ix0 = snapDown(bounds.x0 * d - inkPad, snap);
  const iy0 = snapDown(bounds.y0 * d - inkPad, snap);
  const ix1 = snapUp((bounds.x1 + 1) * d + inkPad, snap);
  const iy1 = snapUp((bounds.y1 + 1) * d + inkPad, snap);
  const sx0 = snapDown(bounds.x0 * d - m, snap);
  const sy0 = snapDown(bounds.y0 * d - m, snap);
  const sx1 = snapUp((bounds.x1 + 1) * d + m, snap);
  const sy1 = snapUp((bounds.y1 + 1) * d + m, snap);

  const single: CanvasStrip = {
    ink: { x: ix0, y: iy0, w: ix1 - ix0, h: iy1 - iy0 },
    shadow: { x: sx0, y: sy0, w: sx1 - sx0, h: sy1 - sy0 },
  };
  const singlePixels = rectArea(single.ink) + rectArea(single.shadow);
  const bboxTiles = (bounds.x1 - bounds.x0 + 1) * (bounds.y1 - bounds.y0 + 1);
  if (
    !crop ||
    singlePixels < MIN_HOLLOW_PIXELS ||
    bounds.litCount > bboxTiles * MAX_HOLLOW_LIT_DENSITY
  ) {
    return { bounds, hole: null, strips: [single] };
  }

  const minHoleTiles = Math.ceil((2 * m) / d) + MIN_HOLE_TILES_PAST_MARGIN;
  const hole = hollowHole(bitmap, bounds, minHoleTiles, minHoleTiles);
  if (!hole) return { bounds, hole: null, strips: [single] };

  const hasTop = hole.y0 > bounds.y0;
  const hasBottom = hole.y1 < bounds.y1;
  const hasLeft = hole.x0 > bounds.x0;
  const hasRight = hole.x1 < bounds.x1;

  const sTopY = hasTop ? snapUp(hole.y0 * d + m, snap) : sy0;
  const sBotY = hasBottom ? snapDown((hole.y1 + 1) * d - m, snap) : sy1;
  const sLeftX = hasLeft ? snapUp(hole.x0 * d + m, snap) : sx0;
  const sRightX = hasRight ? snapDown((hole.x1 + 1) * d - m, snap) : sx1;

  const iTopY = hasTop ? snapUp(hole.y0 * d + inkPad, snap) : iy0;
  const iBotY = hasBottom ? snapDown((hole.y1 + 1) * d - inkPad, snap) : iy1;
  const iLeftX = hasLeft ? snapUp(hole.x0 * d + inkPad, snap) : ix0;
  const iRightX = hasRight ? snapDown((hole.x1 + 1) * d - inkPad, snap) : ix1;

  if (sTopY >= sBotY || sLeftX >= sRightX || iTopY >= iBotY || iLeftX >= iRightX) {
    return { bounds, hole: null, strips: [single] };
  }

  const strips: CanvasStrip[] = [];
  if (hasTop) {
    strips.push({
      ink: { x: ix0, y: iy0, w: ix1 - ix0, h: iTopY - iy0 },
      shadow: { x: sx0, y: sy0, w: sx1 - sx0, h: sTopY - sy0 },
    });
  }
  if (hasBottom) {
    strips.push({
      ink: { x: ix0, y: iBotY, w: ix1 - ix0, h: iy1 - iBotY },
      shadow: { x: sx0, y: sBotY, w: sx1 - sx0, h: sy1 - sBotY },
    });
  }
  if (hasLeft) {
    strips.push({
      ink: { x: ix0, y: iTopY, w: iLeftX - ix0, h: iBotY - iTopY },
      shadow: { x: sx0, y: sTopY, w: sLeftX - sx0, h: sBotY - sTopY },
    });
  }
  if (hasRight) {
    strips.push({
      ink: { x: iRightX, y: iTopY, w: ix1 - iRightX, h: iBotY - iTopY },
      shadow: { x: sRightX, y: sTopY, w: sx1 - sRightX, h: sBotY - sTopY },
    });
  }

  const splitPixels = strips.reduce((sum, s) => sum + rectArea(s.ink) + rectArea(s.shadow), 0);
  if (!strips.length || splitPixels >= singlePixels * HOLLOW_SPLIT_SAVINGS_RATIO) {
    return { bounds, hole: null, strips: [single] };
  }
  return { bounds, hole, strips };
}

/** Share of a `device × device` cell covered by one tile's opaque ink, corners included. */
export function tileFillFraction(geo: TileGeometry): number {
  const size = geo.device - geo.gap;
  const cornerCut = geo.radius > 0 ? (4 - Math.PI) * geo.radius * geo.radius : 0;
  return Math.max(0, (size * size - cornerCut) / (geo.device * geo.device));
}

const GAUSSIAN_SIGMA_REACH = 3;

/** Normalised 1D Gaussian kernel shifted by `offset` samples. */
export function gaussianKernel(sigma: number, offset: number): GaussianKernel {
  const radius = Math.max(1, Math.ceil(sigma * GAUSSIAN_SIGMA_REACH + Math.abs(offset)));
  const length = 2 * radius + 1;
  const weights = new Float32Array(length);
  const invTwoSigmaSq = 0.5 / (sigma * sigma);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const x = i - offset;
    const w = Math.exp(-x * x * invTwoSigmaSq);
    weights[i + radius] = w;
    sum += w;
  }
  if (sum > 0) {
    for (let i = 0; i < length; i++) weights[i] /= sum;
  }
  return { weights, radius };
}
