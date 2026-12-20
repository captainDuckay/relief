import { TIER_THRESHOLDS } from './constants';
import { ClientBox, ClientPoint, PixelBox, PixelPoint, PixelSize, TileGeometry } from './models';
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
const RGB_CHANNELS = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i;

function rgbChannels(color: string): [number, number, number] | undefined {
  const c = color.trim();
  const hex = HEX_CHANNEL.exec(c) ?? SHORT_HEX.exec(c)?.map((h, i) => (i ? h + h : h));
  if (hex) return [1, 2, 3].map((i) => Number.parseInt(hex[i], 16)) as [number, number, number];
  const rgb = RGB_CHANNELS.exec(c);
  return rgb ? ([1, 2, 3].map((i) => Number(rgb[i])) as [number, number, number]) : undefined;
}

/**
 * Quiet ink: a neutral ink that keeps only `share` of its step away from the
 * plane. Multiplied ink steps towards white, screened ink towards black, so
 * the result is still a filter of the plane, just a lighter one. Colours it
 * cannot read are returned as they are.
 */
export function quietInk(ink: string, share: number, blend: string): string {
  const channels = rgbChannels(ink);
  if (!channels || !Number.isFinite(share)) return ink;
  const keep = Math.min(1, Math.max(0, share));
  const neutral = blend.trim() === 'screen' ? 0 : 255;
  const hex = channels
    .map((c) => Math.round(neutral + (c - neutral) * keep))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('');
  return `#${hex}`;
}
