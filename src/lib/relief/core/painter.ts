import { QUIET_INK } from './constants';
import {
  boxesArea,
  canvasStrips,
  changedBoxes,
  gaussianKernel,
  paintedLength,
  parseRgba,
  quietInk,
  revealOrder,
  revealScale,
  tileFillFraction,
} from './functions';
import {
  CanvasLayout,
  CanvasStrip,
  DeviceRect,
  GaussianKernel,
  PaintStyle,
  PixelBox,
  RevealState,
  TileColors,
  TileGeometry,
} from './models';
import { Bitmap } from './raster';

const DEFAULT_PITCH_PX = 3;
/** Share of the ink's step from the plane that quiet ink keeps, unless the theme says otherwise. */
const DEFAULT_QUIET_SHARE = 0.8;
/** Height of the monument tier's bevel bands, as a share of the tile. */
const BEVEL_SHARE = 0.08;
/** Past this share of the bitmap changed, a full paint is as cheap as a partial one. */
const FULL_PAINT_AREA_SHARE = 0.5;
/**
 * Maximum contact-shadow sigma (in tiles) where the 4-neighbour (top-left 2×2)
 * contact atlas matches `ctx.shadowBlur` within ~2/255 mean alpha. Above this
 * (or on flat tier without gaps), a sub-tile separable Gaussian blur is used.
 */
const MAX_NEIGHBORHOOD_SIGMA_TILES = 0.46;
/** Above this sigma (in tiles), 1 sample per tile resolves the Gaussian without aliasing. */
const SINGLE_SAMPLE_SIGMA_TILES = 0.48;
/** Alpha values below this contribute less than half an 8-bit step and are skipped. */
const MIN_VISIBLE_BLUR_ALPHA = 0.001;
const NEIGHBORHOOD_MASK_COUNT = 16;
const REVEAL_SCALE_STEPS = 16;
const REVEAL_MAX_BUCKET = 22;

type Rgba = readonly [number, number, number, number];

const IS_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

function packRgba(r: number, g: number, b: number, a: number): number {
  return IS_LITTLE_ENDIAN
    ? ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff)
    : ((r & 0xff) << 24) | ((g & 0xff) << 16) | ((b & 0xff) << 8) | (a & 0xff);
}

function readColorsFromStyle(style: CSSStyleDeclaration): TileColors {
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const ink = read('--rl-ink-tone', '#bcbcbc');
  const highlight = read('--rl-ink-highlight', '#d2d2d2');
  const lowlight = read('--rl-ink-lowlight', '#ababab');
  const share = Number.parseFloat(read('--rl-ink-quiet', String(DEFAULT_QUIET_SHARE)));
  const blend = read('--rl-ink-blend', 'multiply');
  return {
    ink,
    highlight,
    lowlight,
    quiet: quietInk(ink, share, blend),
    quietHighlight: quietInk(highlight, share, blend),
    quietLowlight: quietInk(lowlight, share, blend),
    shadow: read('--rl-shadow-color', 'rgba(16, 0, 40, 0.42)'),
    cast: Number.parseFloat(read('--rl-cast-strength', '0.5')),
  };
}

function readPitchFromStyle(style: CSSStyleDeclaration, fallback = DEFAULT_PITCH_PX): number {
  const value = Number.parseFloat(style.getPropertyValue('--rl-pitch'));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function readSupersampleFromStyle(style: CSSStyleDeclaration): number {
  const value = Number.parseFloat(style.getPropertyValue('--rl-supersample'));
  return Number.isFinite(value) && value > 0 ? value : 1;
}

/** Reads pitch, supersampling and tile colours in a single `getComputedStyle` call. */
export function readPaintStyle(element: Element, fallbackPitch = DEFAULT_PITCH_PX): PaintStyle {
  const style = getComputedStyle(element);
  return {
    pitch: readPitchFromStyle(style, fallbackPitch),
    supersample: readSupersampleFromStyle(style),
    colors: readColorsFromStyle(style),
  };
}

export function readTileColors(element: Element): TileColors {
  return readColorsFromStyle(getComputedStyle(element));
}

export function readPitch(element: Element, fallback = DEFAULT_PITCH_PX): number {
  return readPitchFromStyle(getComputedStyle(element), fallback);
}

export function readSupersample(element: Element): number {
  return readSupersampleFromStyle(getComputedStyle(element));
}

const rgbaCache = new Map<string, Rgba>();
let colorProbeCtx: CanvasRenderingContext2D | undefined;

function resolveRgba(color: string): Rgba {
  const cached = rgbaCache.get(color);
  if (cached) return cached;
  const parsed = parseRgba(color);
  if (parsed) {
    rgbaCache.set(color, parsed);
    return parsed;
  }
  if (!colorProbeCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    colorProbeCtx = canvas.getContext('2d', { willReadFrequently: true })!;
  }
  colorProbeCtx.clearRect(0, 0, 1, 1);
  colorProbeCtx.fillStyle = color;
  colorProbeCtx.fillRect(0, 0, 1, 1);
  const px = colorProbeCtx.getImageData(0, 0, 1, 1).data;
  const resolved: Rgba = [px[0], px[1], px[2], px[3] / 255];
  rgbaCache.set(color, resolved);
  return resolved;
}

const kernelCache = new Map<string, GaussianKernel>();

function cachedKernel(sigma: number, offset: number): GaussianKernel {
  const key = `${sigma.toFixed(4)}|${offset.toFixed(4)}`;
  const cached = kernelCache.get(key);
  if (cached) return cached;
  const kernel = gaussianKernel(sigma, offset);
  kernelCache.set(key, kernel);
  return kernel;
}

/** The fill and bevels of one ink. */
interface InkColors {
  readonly ink: string;
  readonly highlight: string;
  readonly lowlight: string;
}

interface TileAsset {
  readonly sprite: HTMLCanvasElement;
  readonly pattern: CanvasPattern;
  readonly scaledPatterns: (CanvasPattern | undefined)[];
}

const tileAssetCache = new Map<string, TileAsset>();
const tileMaskPatternCache = new Map<string, CanvasPattern>();

function drawTileShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
): void {
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, size, size);
  }
}

/** Cached tight sprite (for reveal scaling) and `device × device` repeating pattern for one ink. */
function tileAsset(geo: TileGeometry, colors: InkColors): TileAsset {
  const key = `${geo.device}|${geo.gap}|${geo.radius}|${geo.tier}|${colors.ink}|${colors.highlight}|${colors.lowlight}`;
  const cached = tileAssetCache.get(key);
  if (cached) return cached;
  const size = geo.device - geo.gap;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const sctx = sprite.getContext('2d')!;
  sctx.fillStyle = colors.ink;
  drawTileShape(sctx, 0, 0, size, geo.radius);
  if (geo.tier === 'monument') {
    const band = Math.max(1, Math.round(geo.device * BEVEL_SHARE));
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = colors.highlight;
    sctx.fillRect(0, 0, size, band);
    sctx.fillStyle = colors.lowlight;
    sctx.fillRect(0, size - band, size, band);
  }

  const cell = document.createElement('canvas');
  cell.width = cell.height = geo.device;
  const cctx = cell.getContext('2d')!;
  const inset = Math.floor(geo.gap / 2);
  cctx.drawImage(sprite, inset, inset);
  const asset: TileAsset = {
    sprite,
    pattern: cctx.createPattern(cell, 'repeat')!,
    scaledPatterns: Array.from<CanvasPattern | undefined>({ length: REVEAL_MAX_BUCKET + 1 }),
  };
  tileAssetCache.set(key, asset);
  return asset;
}

function scaledTilePattern(asset: TileAsset, geo: TileGeometry, bucket: number): CanvasPattern {
  const existing = asset.scaledPatterns[bucket];
  if (existing) return existing;
  const d = geo.device;
  const size = d - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const scaled = (size * bucket) / REVEAL_SCALE_STEPS;
  const offset = inset + (size - scaled) * 0.5;
  const cell = document.createElement('canvas');
  cell.width = cell.height = d;
  const cctx = cell.getContext('2d')!;
  cctx.imageSmoothingEnabled = true;
  cctx.drawImage(asset.sprite, offset, offset, scaled, scaled);
  const pattern = cctx.createPattern(cell, 'repeat')!;
  asset.scaledPatterns[bucket] = pattern;
  return pattern;
}

function tileAssets(geo: TileGeometry, colors: TileColors): readonly [TileAsset, TileAsset] {
  const main = tileAsset(geo, colors);
  const quiet = tileAsset(geo, {
    ink: colors.quiet,
    highlight: colors.quietHighlight,
    lowlight: colors.quietLowlight,
  });
  return [main, quiet];
}

function tileMaskPattern(geo: TileGeometry): CanvasPattern {
  const key = `${geo.device}|${geo.gap}|${geo.radius}`;
  const cached = tileMaskPatternCache.get(key);
  if (cached) return cached;
  const cell = document.createElement('canvas');
  cell.width = cell.height = geo.device;
  const ctx = cell.getContext('2d')!;
  const size = geo.device - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  ctx.fillStyle = '#000';
  drawTileShape(ctx, inset, inset, size, geo.radius);
  const pattern = ctx.createPattern(cell, 'repeat')!;
  tileMaskPatternCache.set(key, pattern);
  return pattern;
}

interface ContactMaskEntry {
  readonly canvas: HTMLCanvasElement;
  pattern?: CanvasPattern;
}

interface ContactAtlas {
  readonly device: number;
  readonly rgba: Rgba;
  readonly rgbPacked: number;
  readonly tileAlpha: Float32Array;
  readonly kernel: Float32Array;
  readonly scratchImage: ImageData;
  readonly scratchU32: Uint32Array;
  readonly entries: (ContactMaskEntry | undefined)[];
}

const contactAtlasCache = new Map<string, ContactAtlas>();

function getContactAtlas(geo: TileGeometry, shadowColor: string, rgba: Rgba): ContactAtlas {
  const key = `${geo.device}|${geo.gap}|${geo.radius}|${geo.shadowBlur}|${geo.shadowX}|${geo.shadowY}|${shadowColor}`;
  const cached = contactAtlasCache.get(key);
  if (cached) return cached;

  const d = geo.device;
  const size = d - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = d;
  const ctx = sprite.getContext('2d')!;
  ctx.fillStyle = '#fff';
  drawTileShape(ctx, inset, inset, size, geo.radius);
  const imgData = ctx.getImageData(0, 0, d, d).data;
  const tileAlpha = new Float32Array(d * d);
  for (let i = 0; i < d * d; i++) tileAlpha[i] = imgData[i * 4 + 3] / 255;

  // Compute only the [d..3d) × [d..3d) quadrant used by the 4 top-left neighbours.
  const quad = 2 * d;
  const sigma = geo.shadowBlur * 0.5;
  const kx = cachedKernel(sigma, geo.shadowX);
  const ky = cachedKernel(sigma, geo.shadowY);
  const tmp = new Float32Array(d * quad);
  for (let y = 0; y < d; y++) {
    const tmpRow = y * quad;
    const srcRow = y * d;
    for (let x = 0; x < d; x++) {
      const a = tileAlpha[srcRow + x];
      if (a === 0) continue;
      const minI = Math.max(-kx.radius, -x);
      const maxI = Math.min(kx.radius, quad - 1 - x);
      for (let i = minI; i <= maxI; i++) {
        tmp[tmpRow + x + i] += a * kx.weights[i + kx.radius];
      }
    }
  }
  const kernel = new Float32Array(quad * quad);
  for (let y = 0; y < quad; y++) {
    const outRow = y * quad;
    const minSrcY = Math.max(0, y - ky.radius);
    const maxSrcY = Math.min(d - 1, y + ky.radius);
    for (let sy = minSrcY; sy <= maxSrcY; sy++) {
      const w = ky.weights[y - sy + ky.radius];
      const srcRow = sy * quad;
      for (let x = 0; x < quad; x++) {
        kernel[outRow + x] += tmp[srcRow + x] * w;
      }
    }
  }

  const scratchImage = ctx.createImageData(d, d);
  const atlas: ContactAtlas = {
    device: d,
    rgba,
    rgbPacked: packRgba(rgba[0], rgba[1], rgba[2], 0),
    tileAlpha,
    kernel,
    scratchImage,
    scratchU32: new Uint32Array(scratchImage.data.buffer),
    entries: Array.from<ContactMaskEntry | undefined>({ length: NEIGHBORHOOD_MASK_COUNT }),
  };
  contactAtlasCache.set(key, atlas);
  return atlas;
}

function getContactMaskEntry(atlas: ContactAtlas, mask: number): ContactMaskEntry {
  const existing = atlas.entries[mask];
  if (existing) return existing;

  const d = atlas.device;
  const quad = 2 * d;
  const sa = atlas.rgba[3];
  const rgbPacked = atlas.rgbPacked;
  const u32 = atlas.scratchU32;
  u32.fill(0);
  const centerLit = (mask & 8) !== 0;

  for (let ly = 0; ly < d; ly++) {
    const rowOff = ly * d;
    const kRowSame = ly * quad;
    const kRowAbove = (ly + d) * quad;
    for (let lx = 0; lx < d; lx++) {
      const tileA = centerLit ? atlas.tileAlpha[rowOff + lx] : 0;
      if (tileA >= 1) continue;
      let sum = 0;
      if (mask & 1) sum += atlas.kernel[kRowAbove + lx + d];
      if (mask & 2) sum += atlas.kernel[kRowAbove + lx];
      if (mask & 4) sum += atlas.kernel[kRowSame + lx + d];
      if (mask & 8) sum += atlas.kernel[kRowSame + lx];
      if (sum > MIN_VISIBLE_BLUR_ALPHA) {
        const clamped = sum > 1 ? 1 : sum;
        const alpha = Math.min(255, Math.round(clamped * sa * (1 - tileA) * 255));
        if (alpha > 0) {
          u32[rowOff + lx] = IS_LITTLE_ENDIAN
            ? (alpha << 24) | rgbPacked
            : rgbPacked | (alpha & 0xff);
        }
      }
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = d;
  canvas.getContext('2d')!.putImageData(atlas.scratchImage, 0, 0);
  const entry: ContactMaskEntry = { canvas };
  atlas.entries[mask] = entry;
  return entry;
}

function getContactMaskPattern(entry: ContactMaskEntry): CanvasPattern {
  return (entry.pattern ??= entry.canvas.getContext('2d')!.createPattern(entry.canvas, 'repeat')!);
}

interface MaskSurface {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly imageData: ImageData;
  readonly u32: Uint32Array;
}

interface CastSurface {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
}

interface UploadedMask {
  readonly surface: MaskSurface;
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
  readonly lit: boolean;
  readonly hasQuiet: boolean;
}

// Power-of-two bucketed scratch canvases avoid Skia paying large-surface filter costs on small icons.
const maskSurfacePool = new Map<string, MaskSurface>();
const castSurfacePool = new Map<string, CastSurface>();
let canvasFilterSupported: boolean | undefined;

function bucketSize(n: number): number {
  let size = 32;
  while (size < n) size <<= 1;
  return size;
}

function getMaskSurface(needW: number, needH: number): MaskSurface | undefined {
  const bw = bucketSize(needW);
  const bh = bucketSize(needH);
  const key = `${bw}x${bh}`;
  const existing = maskSurfacePool.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  const imageData = ctx.createImageData(bw, bh);
  const surface: MaskSurface = {
    canvas,
    ctx,
    imageData,
    u32: new Uint32Array(imageData.data.buffer),
  };
  maskSurfacePool.set(key, surface);
  return surface;
}

function getCastSurface(cw: number, ch: number): CastSurface | undefined {
  const bw = bucketSize(cw);
  const bh = bucketSize(ch);
  const key = `${bw}x${bh}`;
  const existing = castSurfacePool.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  if (canvasFilterSupported === undefined) {
    canvasFilterSupported = typeof ctx.filter === 'string';
  }
  const surface: CastSurface = { canvas, ctx };
  castSurfacePool.set(key, surface);
  return surface;
}

let blurTmp = new Float32Array(0);
let blurOut = new Float32Array(0);
let blurActiveRows = new Uint8Array(0);
let blurCanvas: HTMLCanvasElement | undefined;
let blurCtx: CanvasRenderingContext2D | undefined;
let blurImageData: ImageData | undefined;
let blurU32: Uint32Array | undefined;

const maskFirstX = new Int32Array(NEIGHBORHOOD_MASK_COUNT);
const maskFirstY = new Int32Array(NEIGHBORHOOD_MASK_COUNT);
const maskCounts = new Uint8Array(NEIGHBORHOOD_MASK_COUNT);
const maskPaths = Array.from<Path2D | undefined>({ length: NEIGHBORHOOD_MASK_COUNT });
const touchedMasks: number[] = [];

function ensureFloatScratch(
  current: Float32Array<ArrayBuffer>,
  needed: number,
): Float32Array<ArrayBuffer> {
  return current.length >= needed ? current : new Float32Array(needed);
}

function uploadMaskRegion(
  bitmap: Bitmap,
  x0: number,
  y0: number,
  w: number,
  h: number,
  packedColor: number,
): UploadedMask | undefined {
  if (w <= 0 || h <= 0) return undefined;
  // Extra 1px transparent guard prevents Skia from sampling stale pixels from earlier uploads.
  const needW = w + 1;
  const needH = h + 1;
  const surface = getMaskSurface(needW, needH);
  if (!surface) return undefined;
  const stride = surface.canvas.width;
  const u32 = surface.u32;
  const { width: bw, data } = bitmap;
  let lit = false;
  let hasQuiet = false;

  for (let y = 0; y < h; y++) {
    const srcRow = (y0 + y) * bw + x0;
    const dstRow = y * stride;
    for (let x = 0; x < w; x++) {
      const value = data[srcRow + x];
      if (value) {
        u32[dstRow + x] = packedColor;
        lit = true;
        if (value === QUIET_INK) hasQuiet = true;
      } else {
        u32[dstRow + x] = 0;
      }
    }
    u32[dstRow + w] = 0;
  }
  u32.fill(0, h * stride, h * stride + needW);

  if (lit) surface.ctx.putImageData(surface.imageData, 0, 0, 0, 0, needW, needH);
  return { surface, x0, y0, w, h, lit, hasQuiet };
}

function drawFilteredCastBlur(
  sctx: CanvasRenderingContext2D,
  bitmap: Bitmap,
  geo: TileGeometry,
  rgba: Rgba,
  region: DeviceRect,
  castAlpha: number,
  fillFraction: number,
  mask: UploadedMask,
): boolean {
  if (canvasFilterSupported === false) return false;

  const d = geo.device;
  const size = d - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const centerShift = inset + size * 0.5 - d * 0.5;
  const sigmaTiles = geo.castBlur / (2 * d);
  const pad = Math.ceil(sigmaTiles * 3) + 1;

  const tx0 = Math.floor((region.x - geo.castX - centerShift) / d);
  const tx1 = Math.ceil((region.x + region.w - geo.castX - centerShift) / d);
  const ty0 = Math.floor((region.y - geo.castY - centerShift) / d);
  const ty1 = Math.ceil((region.y + region.h - geo.castY - centerShift) / d);

  const sx0 = Math.max(0, tx0 - pad);
  const sx1 = Math.min(bitmap.width, tx1 + pad);
  const sy0 = Math.max(0, ty0 - pad);
  const sy1 = Math.min(bitmap.height, ty1 + pad);
  const sw = sx1 - sx0;
  const sh = sy1 - sy0;
  if (sw <= 0 || sh <= 0) return true;

  if (sx0 < mask.x0 || sy0 < mask.y0 || sx1 > mask.x0 + mask.w || sy1 > mask.y0 + mask.h) {
    return false;
  }
  if (!mask.lit) return true;

  const cw = sw + 2 * pad;
  const ch = sh + 2 * pad;
  const castSurface = getCastSurface(cw, ch);
  if (!castSurface || !canvasFilterSupported) return false;

  const cctx = castSurface.ctx;
  cctx.filter = 'none';
  cctx.clearRect(0, 0, cw, ch);
  cctx.filter = `blur(${sigmaTiles}px)`;
  cctx.imageSmoothingEnabled = false;
  cctx.drawImage(mask.surface.canvas, sx0 - mask.x0, sy0 - mask.y0, sw, sh, pad, pad, sw, sh);
  cctx.filter = 'none';

  sctx.globalAlpha = Math.min(1, rgba[3] * castAlpha * fillFraction);
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(
    castSurface.canvas,
    0,
    0,
    cw,
    ch,
    (sx0 - pad) * d + geo.castX + centerShift,
    (sy0 - pad) * d + geo.castY + centerShift,
    cw * d,
    ch * d,
  );
  sctx.globalAlpha = 1;
  return true;
}

function drawSeparableBlur(
  sctx: CanvasRenderingContext2D,
  bitmap: Bitmap,
  geo: TileGeometry,
  rgba: Rgba,
  region: DeviceRect,
  sub: 1 | 2,
  blurPx: number,
  offX: number,
  offY: number,
  alphaScale: number,
  fillFraction: number,
): void {
  const { width: bw, height: bh, data } = bitmap;
  const d = geo.device;
  const step = d / sub;
  const size = d - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const centerShift = inset + size * 0.5 - d * 0.5;
  const sigma = blurPx / (2 * step);
  const ox = (offX + centerShift) / step;
  const oy = (offY + centerShift) / step;
  const kx = cachedKernel(sigma, ox);
  const ky = cachedKernel(sigma, oy);

  const gx0 = Math.floor(region.x / step) - 1;
  const gx1 = Math.ceil((region.x + region.w) / step);
  const gy0 = Math.floor(region.y / step) - 1;
  const gy1 = Math.ceil((region.y + region.h) / step);
  const cw = gx1 - gx0 + 1;
  const ch = gy1 - gy0 + 1;
  if (cw <= 0 || ch <= 0) return;

  const tx0 = Math.max(0, Math.floor((gx0 - kx.radius) / sub));
  const tx1 = Math.min(bw - 1, Math.floor((gx1 + kx.radius) / sub));
  const ty0 = Math.max(0, Math.floor((gy0 - ky.radius) / sub));
  const ty1 = Math.min(bh - 1, Math.floor((gy1 + ky.radius) / sub));
  if (tx0 > tx1 || ty0 > ty1) return;

  const tileRows = ty1 - ty0 + 1;
  const tmpLen = tileRows * cw;
  const outLen = ch * cw;
  blurTmp = ensureFloatScratch(blurTmp, tmpLen);
  blurOut = ensureFloatScratch(blurOut, outLen);
  if (blurActiveRows.length < tileRows) blurActiveRows = new Uint8Array(tileRows);
  blurTmp.fill(0, 0, tmpLen);

  const kwx = kx.weights;
  const rx = kx.radius;
  let anyLit = false;
  let minOutX = cw;
  let maxOutX = -1;

  for (let ty = ty0; ty <= ty1; ty++) {
    const rowOff = ty * bw;
    const tmpRow = (ty - ty0) * cw;
    let rowLit = false;
    for (let tx = tx0; tx <= tx1; tx++) {
      if (!data[rowOff + tx]) continue;
      rowLit = true;
      if (sub === 1) {
        const cx = tx - gx0;
        const i0 = Math.max(-rx, -cx);
        const i1 = Math.min(rx, cw - 1 - cx);
        if (cx + i0 < minOutX) minOutX = cx + i0;
        if (cx + i1 > maxOutX) maxOutX = cx + i1;
        for (let i = i0; i <= i1; i++) {
          blurTmp[tmpRow + cx + i] += kwx[i + rx] * fillFraction;
        }
      } else {
        const base = tx * 2 - gx0;
        for (let s = 0; s < 2; s++) {
          const cx = base + s;
          const i0 = Math.max(-rx, -cx);
          const i1 = Math.min(rx, cw - 1 - cx);
          if (cx + i0 < minOutX) minOutX = cx + i0;
          if (cx + i1 > maxOutX) maxOutX = cx + i1;
          for (let i = i0; i <= i1; i++) {
            blurTmp[tmpRow + cx + i] += kwx[i + rx] * fillFraction;
          }
        }
      }
    }
    blurActiveRows[ty - ty0] = rowLit ? 1 : 0;
    if (rowLit) anyLit = true;
  }
  if (!anyLit || maxOutX < minOutX) return;

  blurOut.fill(0, 0, outLen);
  const kwy = ky.weights;
  const ry = ky.radius;

  for (let ty = ty0; ty <= ty1; ty++) {
    if (!blurActiveRows[ty - ty0]) continue;
    const tmpRow = (ty - ty0) * cw;
    const syStart = ty * sub;
    const cy0 = Math.max(0, syStart - ry - gy0);
    const cy1 = Math.min(ch - 1, syStart + (sub - 1) + ry - gy0);
    for (let cy = cy0; cy <= cy1; cy++) {
      const gy = gy0 + cy;
      let w = 0;
      if (sub === 1) {
        w = kwy[gy - syStart + ry];
      } else {
        const d0 = gy - syStart;
        if (d0 >= -ry && d0 <= ry) w += kwy[d0 + ry];
        const d1 = d0 - 1;
        if (d1 >= -ry && d1 <= ry) w += kwy[d1 + ry];
      }
      if (w === 0) continue;
      const outRow = cy * cw;
      for (let cx = minOutX; cx <= maxOutX; cx++) {
        blurOut[outRow + cx] += blurTmp[tmpRow + cx] * w;
      }
    }
  }

  if (!blurCanvas) {
    blurCanvas = document.createElement('canvas');
    blurCanvas.width = 0;
    blurCanvas.height = 0;
    blurCtx = blurCanvas.getContext('2d')!;
  }
  if (!blurImageData || blurCanvas.width < cw || blurCanvas.height < ch) {
    blurCanvas.width = Math.max(blurCanvas.width, cw);
    blurCanvas.height = Math.max(blurCanvas.height, ch);
    blurImageData = blurCtx!.createImageData(blurCanvas.width, blurCanvas.height);
    blurU32 = new Uint32Array(blurImageData.data.buffer);
  }

  const stride = blurCanvas.width;
  const u32 = blurU32!;
  const [sr, sg, sb, sa] = rgba;
  const rgbPacked = packRgba(sr, sg, sb, 0);
  const maxAlpha = sa * alphaScale * 255;

  for (let cy = 0; cy < ch; cy++) {
    const outRow = cy * cw;
    const imgRow = cy * stride;
    if (minOutX > 0) u32.fill(0, imgRow, imgRow + minOutX);
    for (let cx = minOutX; cx <= maxOutX; cx++) {
      const v = blurOut[outRow + cx];
      if (v > MIN_VISIBLE_BLUR_ALPHA) {
        const clamped = v > 1 ? 1 : v;
        const a = Math.min(255, Math.round(clamped * maxAlpha));
        u32[imgRow + cx] =
          a > 0 ? (IS_LITTLE_ENDIAN ? (a << 24) | rgbPacked : rgbPacked | (a & 0xff)) : 0;
      } else {
        u32[imgRow + cx] = 0;
      }
    }
    if (maxOutX + 1 < cw) u32.fill(0, imgRow + maxOutX + 1, imgRow + cw);
  }

  blurCtx!.putImageData(blurImageData!, 0, 0, 0, 0, cw, ch);
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(blurCanvas, 0, 0, cw, ch, gx0 * step, gy0 * step, cw * step, ch * step);
}

function drawContactMasks(
  sctx: CanvasRenderingContext2D,
  bitmap: Bitmap,
  geo: TileGeometry,
  shadowColor: string,
  rgba: Rgba,
  region: DeviceRect,
): void {
  const { width: bw, height: bh, data } = bitmap;
  const d = geo.device;
  const cx0 = Math.max(0, Math.floor(region.x / d));
  const cx1 = Math.min(bw, Math.ceil((region.x + region.w) / d) - 1);
  const cy0 = Math.max(0, Math.floor(region.y / d));
  const cy1 = Math.min(bh, Math.ceil((region.y + region.h) / d) - 1);
  if (cx0 > cx1 || cy0 > cy1) return;

  const atlas = getContactAtlas(geo, shadowColor, rgba);
  touchedMasks.length = 0;

  const recordRun = (mask: number, startX: number, y: number, len: number) => {
    const count = maskCounts[mask];
    if (count === 0) {
      touchedMasks.push(mask);
      if (len === 1) {
        maskCounts[mask] = 1;
        maskFirstX[mask] = startX;
        maskFirstY[mask] = y;
        return;
      }
      maskCounts[mask] = 2;
      const path = new Path2D();
      path.rect(startX * d, y * d, len * d, d);
      maskPaths[mask] = path;
      return;
    }
    if (count === 1) {
      maskCounts[mask] = 2;
      const path = new Path2D();
      path.rect(maskFirstX[mask] * d, maskFirstY[mask] * d, d, d);
      path.rect(startX * d, y * d, len * d, d);
      maskPaths[mask] = path;
      return;
    }
    maskPaths[mask]!.rect(startX * d, y * d, len * d, d);
  };

  const innerEnd = Math.min(cx1, bw - 1);
  for (let cy = cy0; cy <= cy1; cy++) {
    const r0 = cy > 0 ? (cy - 1) * bw : -1;
    const r1 = cy < bh ? cy * bw : -1;

    let prevTop = r0 >= 0 && cx0 > 0 && data[r0 + cx0 - 1] ? 1 : 0;
    let prevCur = r1 >= 0 && cx0 > 0 && data[r1 + cx0 - 1] ? 4 : 0;
    let runMask = 0;
    let runStart = cx0;

    if (r0 >= 0 && r1 >= 0) {
      for (let cx = cx0; cx <= innerEnd; cx++) {
        const curTop = data[r0 + cx] ? 1 : 0;
        const curCur = data[r1 + cx] ? 4 : 0;
        const mask = prevTop | (curTop << 1) | prevCur | (curCur << 1);
        prevTop = curTop;
        prevCur = curCur;
        if (mask === runMask) continue;
        if (runMask !== 0) recordRun(runMask, runStart, cy, cx - runStart);
        runMask = mask;
        runStart = cx;
      }
      if (cx1 >= bw) {
        const mask = prevTop | prevCur;
        if (mask !== runMask) {
          if (runMask !== 0) recordRun(runMask, runStart, cy, bw - runStart);
          runMask = mask;
          runStart = bw;
        }
      }
    } else {
      for (let cx = cx0; cx <= cx1; cx++) {
        const curTop = r0 >= 0 && cx < bw && data[r0 + cx] ? 1 : 0;
        const curCur = r1 >= 0 && cx < bw && data[r1 + cx] ? 4 : 0;
        const mask = prevTop | (curTop << 1) | prevCur | (curCur << 1);
        prevTop = curTop;
        prevCur = curCur;
        if (mask === runMask) continue;
        if (runMask !== 0) recordRun(runMask, runStart, cy, cx - runStart);
        runMask = mask;
        runStart = cx;
      }
    }
    if (runMask !== 0) recordRun(runMask, runStart, cy, cx1 + 1 - runStart);
  }

  for (let i = 0; i < touchedMasks.length; i++) {
    const mask = touchedMasks[i];
    const entry = getContactMaskEntry(atlas, mask);
    const path = maskPaths[mask];
    if (path) {
      sctx.fillStyle = getContactMaskPattern(entry);
      sctx.fill(path);
      maskPaths[mask] = undefined;
    } else {
      sctx.drawImage(entry.canvas, maskFirstX[mask] * d, maskFirstY[mask] * d);
    }
    maskCounts[mask] = 0;
  }
  touchedMasks.length = 0;
}

function buildLitPath(bitmap: Bitmap, geo: TileGeometry, region: DeviceRect): Path2D | null {
  const { width: bw, height: bh, data } = bitmap;
  const d = geo.device;
  const tx0 = Math.max(0, Math.floor(region.x / d));
  const tx1 = Math.min(bw, Math.ceil((region.x + region.w) / d));
  const ty0 = Math.max(0, Math.floor(region.y / d));
  const ty1 = Math.min(bh, Math.ceil((region.y + region.h) / d));
  let path: Path2D | null = null;
  for (let y = ty0; y < ty1; y++) {
    const row = y * bw;
    let x = tx0;
    while (x < tx1) {
      if (!data[row + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < tx1 && data[row + x]) x++;
      path ??= new Path2D();
      path.rect(start * d, y * d, (x - start) * d, d);
    }
  }
  return path;
}

function sizeCanvasRect(canvas: HTMLCanvasElement, rect: DeviceRect, deviceScale: number): void {
  if (canvas.width !== rect.w) canvas.width = rect.w;
  if (canvas.height !== rect.h) canvas.height = rect.h;
  const style = canvas.style;
  const w = `${rect.w / deviceScale}px`;
  const h = `${rect.h / deviceScale}px`;
  const left = `${rect.x / deviceScale}px`;
  const top = `${rect.y / deviceScale}px`;
  if (style.width !== w) style.width = w;
  if (style.height !== h) style.height = h;
  if (style.left !== left) style.left = left;
  if (style.top !== top) style.top = top;
}

function clearCanvas(canvas: HTMLCanvasElement): void {
  if (canvas.width !== 0) canvas.width = 0;
  if (canvas.height !== 0) canvas.height = 0;
  const style = canvas.style;
  if (style.width !== '0px') style.width = '0px';
  if (style.height !== '0px') style.height = '0px';
}

function intersectRect(a: DeviceRect, b: DeviceRect): DeviceRect | null {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

function paintInkRegion(
  ctx: CanvasRenderingContext2D,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  canvasRect: DeviceRect,
  clipRect: DeviceRect | null,
  reveal?: RevealState,
  uploadedMask?: UploadedMask,
): void {
  const target = clipRect ?? canvasRect;
  ctx.setTransform(1, 0, 0, 1, -canvasRect.x, -canvasRect.y);
  ctx.globalCompositeOperation = 'source-over';
  if (clipRect) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
    ctx.clip();
  }
  ctx.clearRect(target.x, target.y, target.w, target.h);

  const [mainAsset, quietAsset] = tileAssets(geo, colors);
  const d = geo.device;
  const size = d - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const progress = reveal?.progress ?? 1;
  const animating = progress < 1 && reveal !== undefined && reveal.direction !== 'none';
  const { width: bw, height: bh, data } = bitmap;

  const tx0 = Math.max(0, Math.floor(target.x / d));
  const tx1 = Math.min(bw, Math.ceil((target.x + target.w) / d));
  const ty0 = Math.max(0, Math.floor(target.y / d));
  const ty1 = Math.min(bh, Math.ceil((target.y + target.h) / d));

  if (
    !animating &&
    uploadedMask &&
    !uploadedMask.hasQuiet &&
    tx0 >= uploadedMask.x0 &&
    ty0 >= uploadedMask.y0 &&
    tx1 <= uploadedMask.x0 + uploadedMask.w &&
    ty1 <= uploadedMask.y0 + uploadedMask.h
  ) {
    const sw = tx1 - tx0;
    const sh = ty1 - ty0;
    if (uploadedMask.lit && sw > 0 && sh > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        uploadedMask.surface.canvas,
        tx0 - uploadedMask.x0,
        ty0 - uploadedMask.y0,
        sw,
        sh,
        tx0 * d,
        ty0 * d,
        sw * d,
        sh * d,
      );
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = mainAsset.pattern;
      ctx.fillRect(tx0 * d, ty0 * d, sw * d, sh * d);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (clipRect) ctx.restore();
    return;
  }

  let mainPath: Path2D | null = null;
  let quietPath: Path2D | null = null;
  let mainScalePath: Path2D | null = null;
  let quietScalePath: Path2D | null = null;
  let mainBucketPaths: (Path2D | undefined)[] | undefined;
  let quietBucketPaths: (Path2D | undefined)[] | undefined;

  const appendRun = (value: number, x: number, y: number, len: number) => {
    if (value === QUIET_INK) {
      quietPath ??= new Path2D();
      quietPath.rect(x * d, y * d, len * d, d);
    } else {
      mainPath ??= new Path2D();
      mainPath.rect(x * d, y * d, len * d, d);
    }
  };

  const appendBucketRun = (value: number, bucket: number, x: number, y: number, len: number) => {
    if (bucket === REVEAL_SCALE_STEPS) {
      appendRun(value, x, y, len);
      return;
    }
    if (value === QUIET_INK) {
      quietBucketPaths ??= Array.from<Path2D | undefined>({ length: REVEAL_MAX_BUCKET + 1 });
      const path = (quietBucketPaths[bucket] ??= new Path2D());
      path.rect(x * d, y * d, len * d, d);
    } else {
      mainBucketPaths ??= Array.from<Path2D | undefined>({ length: REVEAL_MAX_BUCKET + 1 });
      const path = (mainBucketPaths[bucket] ??= new Path2D());
      path.rect(x * d, y * d, len * d, d);
    }
  };

  if (!animating) {
    for (let y = ty0; y < ty1; y++) {
      const row = y * bw;
      let x = tx0;
      while (x < tx1) {
        const value = data[row + x];
        if (!value) {
          x++;
          continue;
        }
        const start = x;
        while (x < tx1 && data[row + x] === value) x++;
        appendRun(value, start, y, x - start);
      }
    }
  } else {
    const direction = reveal.direction;
    const flatRectTile = geo.radius === 0 && geo.tier !== 'monument';
    if (!flatRectTile) ctx.imageSmoothingEnabled = true;

    const emitScalingRun = (value: number, x: number, y: number, len: number, scale: number) => {
      const bucket = Math.min(REVEAL_MAX_BUCKET, Math.round(scale * REVEAL_SCALE_STEPS));
      if (bucket <= 0) return;
      const qScale = bucket / REVEAL_SCALE_STEPS;
      if (size * qScale <= d) {
        appendBucketRun(value, bucket, x, y, len);
        return;
      }
      const scaled = size * scale;
      const offset = inset + (size - scaled) * 0.5;
      const py = y * d + offset;
      for (let i = 0; i < len; i++) {
        const px = (x + i) * d + offset;
        if (flatRectTile) {
          if (value === QUIET_INK) {
            quietScalePath ??= new Path2D();
            quietScalePath.rect(px, py, scaled, scaled);
          } else {
            mainScalePath ??= new Path2D();
            mainScalePath.rect(px, py, scaled, scaled);
          }
        } else {
          const asset = value === QUIET_INK ? quietAsset : mainAsset;
          ctx.drawImage(asset.sprite, px, py, scaled, scaled);
        }
      }
    };

    if (direction === 'down' || direction === 'up') {
      for (let y = ty0; y < ty1; y++) {
        const scale = revealScale(progress, revealOrder(0, y, bw, bh, direction));
        if (scale <= 0) continue;
        const row = y * bw;
        let x = tx0;
        while (x < tx1) {
          const value = data[row + x];
          if (!value) {
            x++;
            continue;
          }
          const start = x;
          while (x < tx1 && data[row + x] === value) x++;
          if (scale === 1) appendRun(value, start, y, x - start);
          else emitScalingRun(value, start, y, x - start, scale);
        }
      }
    } else if (direction === 'left' || direction === 'right') {
      const colCount = tx1 - tx0;
      const colScales = new Float32Array(colCount);
      for (let i = 0; i < colCount; i++) {
        colScales[i] = revealScale(progress, revealOrder(tx0 + i, 0, bw, bh, direction));
      }
      for (let y = ty0; y < ty1; y++) {
        const row = y * bw;
        let x = tx0;
        while (x < tx1) {
          const scale = colScales[x - tx0];
          const value = data[row + x];
          if (!value || scale <= 0) {
            x++;
            continue;
          }
          if (scale === 1) {
            const start = x;
            while (x < tx1 && data[row + x] === value && colScales[x - tx0] === 1) x++;
            appendRun(value, start, y, x - start);
          } else {
            emitScalingRun(value, x, y, 1, scale);
            x++;
          }
        }
      }
    } else {
      for (let y = ty0; y < ty1; y++) {
        const row = y * bw;
        for (let x = tx0; x < tx1; x++) {
          const value = data[row + x];
          if (!value) continue;
          const scale = revealScale(progress, revealOrder(x, y, bw, bh, direction));
          if (scale <= 0) continue;
          if (scale === 1) appendRun(value, x, y, 1);
          else emitScalingRun(value, x, y, 1, scale);
        }
      }
    }
  }

  if (mainPath) {
    ctx.fillStyle = mainAsset.pattern;
    ctx.fill(mainPath);
  }
  if (quietPath) {
    ctx.fillStyle = quietAsset.pattern;
    ctx.fill(quietPath);
  }
  if (mainBucketPaths) {
    for (let bucket = 1; bucket <= REVEAL_MAX_BUCKET; bucket++) {
      const path = mainBucketPaths[bucket];
      if (!path) continue;
      ctx.fillStyle = scaledTilePattern(mainAsset, geo, bucket);
      ctx.fill(path);
    }
  }
  if (quietBucketPaths) {
    for (let bucket = 1; bucket <= REVEAL_MAX_BUCKET; bucket++) {
      const path = quietBucketPaths[bucket];
      if (!path) continue;
      ctx.fillStyle = scaledTilePattern(quietAsset, geo, bucket);
      ctx.fill(path);
    }
  }
  if (mainScalePath) {
    ctx.fillStyle = colors.ink;
    ctx.fill(mainScalePath);
  }
  if (quietScalePath) {
    ctx.fillStyle = colors.quiet;
    ctx.fill(quietScalePath);
  }
  if (clipRect) ctx.restore();
}

function paintShadowRegion(
  sctx: CanvasRenderingContext2D,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  canvasRect: DeviceRect,
  clipRect: DeviceRect | null,
  uploadedMask?: UploadedMask,
): void {
  const target = clipRect ?? canvasRect;
  sctx.setTransform(1, 0, 0, 1, -canvasRect.x, -canvasRect.y);
  sctx.globalCompositeOperation = 'source-over';
  sctx.globalAlpha = 1;
  if (clipRect) {
    sctx.save();
    sctx.beginPath();
    sctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
    sctx.clip();
  }
  sctx.clearRect(target.x, target.y, target.w, target.h);

  const rgba = resolveRgba(colors.shadow);
  const fillFraction = tileFillFraction(geo);
  const castAlpha = Math.min(1, colors.cast);
  const useNeighborhood =
    geo.shadowBlur * 0.5 <= geo.device * MAX_NEIGHBORHOOD_SIGMA_TILES && geo.gap > 0;
  const d = geo.device;
  let litPath: Path2D | null | undefined;
  const getLitPath = (): Path2D | null => {
    if (litPath === undefined) litPath = buildLitPath(bitmap, geo, target);
    return litPath;
  };

  const cutLitCells = () => {
    const tx0 = Math.max(0, Math.floor(target.x / d));
    const tx1 = Math.min(bitmap.width, Math.ceil((target.x + target.w) / d));
    const ty0 = Math.max(0, Math.floor(target.y / d));
    const ty1 = Math.min(bitmap.height, Math.ceil((target.y + target.h) / d));
    if (
      uploadedMask &&
      tx0 >= uploadedMask.x0 &&
      ty0 >= uploadedMask.y0 &&
      tx1 <= uploadedMask.x0 + uploadedMask.w &&
      ty1 <= uploadedMask.y0 + uploadedMask.h
    ) {
      const sw = tx1 - tx0;
      const sh = ty1 - ty0;
      if (uploadedMask.lit && sw > 0 && sh > 0) {
        sctx.globalCompositeOperation = 'destination-out';
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(
          uploadedMask.surface.canvas,
          tx0 - uploadedMask.x0,
          ty0 - uploadedMask.y0,
          sw,
          sh,
          tx0 * d,
          ty0 * d,
          sw * d,
          sh * d,
        );
        sctx.globalCompositeOperation = 'source-over';
      }
      return;
    }
    const cells = getLitPath();
    if (cells) {
      sctx.globalCompositeOperation = 'destination-out';
      sctx.fillStyle = '#000';
      sctx.fill(cells);
      sctx.globalCompositeOperation = 'source-over';
    }
  };

  const cutLitTiles = (): void => {
    if (geo.gap === 0 && geo.radius === 0) {
      cutLitCells();
      return;
    }
    const tiles = getLitPath();
    if (tiles) {
      sctx.globalCompositeOperation = 'destination-out';
      sctx.fillStyle = tileMaskPattern(geo);
      sctx.fill(tiles);
      sctx.globalCompositeOperation = 'source-over';
    }
  };

  if (castAlpha > 0) {
    const usedFilter =
      uploadedMask !== undefined &&
      drawFilteredCastBlur(sctx, bitmap, geo, rgba, target, castAlpha, fillFraction, uploadedMask);
    if (!usedFilter) {
      drawSeparableBlur(
        sctx,
        bitmap,
        geo,
        rgba,
        target,
        1,
        geo.castBlur,
        geo.castX,
        geo.castY,
        castAlpha,
        fillFraction,
      );
    }
    cutLitCells();
  }

  if (useNeighborhood) {
    drawContactMasks(sctx, bitmap, geo, colors.shadow, rgba, target);
  } else {
    const sub: 1 | 2 = geo.shadowBlur * 0.5 >= geo.device * SINGLE_SAMPLE_SIGMA_TILES ? 1 : 2;
    drawSeparableBlur(
      sctx,
      bitmap,
      geo,
      rgba,
      target,
      sub,
      geo.shadowBlur,
      geo.shadowX,
      geo.shadowY,
      1,
      fillFraction,
    );
    cutLitTiles();
  }

  if (clipRect) sctx.restore();
}

function maskTileBoundsForRect(
  bitmap: Bitmap,
  geo: TileGeometry,
  inkRect: DeviceRect,
  shadowRect: DeviceRect | null,
): { readonly x0: number; readonly y0: number; readonly w: number; readonly h: number } {
  const d = geo.device;
  let x0 = Math.floor(inkRect.x / d);
  let x1 = Math.ceil((inkRect.x + inkRect.w) / d);
  let y0 = Math.floor(inkRect.y / d);
  let y1 = Math.ceil((inkRect.y + inkRect.h) / d);

  if (shadowRect) {
    const pad = Math.ceil((geo.castBlur / (2 * d)) * 3) + 2;
    const sx0 = Math.floor((shadowRect.x - geo.castX) / d) - pad;
    const sx1 = Math.ceil((shadowRect.x + shadowRect.w - geo.castX) / d) + pad;
    const sy0 = Math.floor((shadowRect.y - geo.castY) / d) - pad;
    const sy1 = Math.ceil((shadowRect.y + shadowRect.h - geo.castY) / d) + pad;
    const rx0 = Math.floor(shadowRect.x / d);
    const rx1 = Math.ceil((shadowRect.x + shadowRect.w) / d);
    const ry0 = Math.floor(shadowRect.y / d);
    const ry1 = Math.ceil((shadowRect.y + shadowRect.h) / d);
    if (sx0 < x0) x0 = sx0;
    if (rx0 < x0) x0 = rx0;
    if (sx1 > x1) x1 = sx1;
    if (rx1 > x1) x1 = rx1;
    if (sy0 < y0) y0 = sy0;
    if (ry0 < y0) y0 = ry0;
    if (sy1 > y1) y1 = sy1;
    if (ry1 > y1) y1 = ry1;
  }

  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(bitmap.width, x1);
  y1 = Math.min(bitmap.height, y1);
  return { x0, y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

function boxInsideLayout(box: PixelBox, bitmap: Bitmap, layout: CanvasLayout): boolean {
  const { bounds, hole } = layout;
  if (!bounds) return false;
  const { width: bw, data } = bitmap;
  for (let y = box.y0; y <= box.y1; y++) {
    const row = y * bw;
    for (let x = box.x0; x <= box.x1; x++) {
      if (!data[row + x]) continue;
      if (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1) return false;
      if (hole && x >= hole.x0 && x <= hole.x1 && y >= hole.y0 && y <= hole.y1) return false;
    }
  }
  return true;
}

/**
 * Paints a partitioned strip layout onto parallel `inks` and `shadows` arrays.
 * Each strip owns a disjoint slice of the bitmap so hollow frames never allocate
 * canvas memory for their empty interior.
 */
export function paintStripLayout(
  inks: readonly HTMLCanvasElement[],
  shadows: readonly HTMLCanvasElement[],
  layout: CanvasLayout,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  reveal?: RevealState,
  withShadow = true,
): void {
  const { strips } = layout;
  const rgba = resolveRgba(colors.shadow);
  const packedShadow = packRgba(rgba[0], rgba[1], rgba[2], 255);
  const animating = reveal !== undefined && reveal.progress < 1 && reveal.direction !== 'none';

  for (let i = 0; i < strips.length; i++) {
    const strip = strips[i];
    const ink = inks[i];
    const shadow = shadows[i];
    let uploaded: UploadedMask | undefined;
    if (!animating || withShadow) {
      const bounds = maskTileBoundsForRect(
        bitmap,
        geo,
        strip.ink,
        withShadow ? strip.shadow : null,
      );
      uploaded = uploadMaskRegion(bitmap, bounds.x0, bounds.y0, bounds.w, bounds.h, packedShadow);
    }

    sizeCanvasRect(ink, strip.ink, geo.deviceScale);
    const ctx = ink.getContext('2d');
    if (ctx) paintInkRegion(ctx, bitmap, geo, colors, strip.ink, null, reveal, uploaded);

    if (!withShadow) {
      clearCanvas(shadow);
      continue;
    }
    sizeCanvasRect(shadow, strip.shadow, geo.deviceScale);
    const sctx = shadow.getContext('2d');
    if (sctx) paintShadowRegion(sctx, bitmap, geo, colors, strip.shadow, null, uploaded);
  }
  for (let i = strips.length; i < inks.length; i++) {
    clearCanvas(inks[i]);
    clearCanvas(shadows[i]);
  }
}

export type DirtyPaintOutcome = 'painted' | 'noop' | 'full';

/**
 * Repaints only changed boxes across an existing strip layout. Returns `'noop'`
 * when two bitmaps are pixel-identical, or `'full'` when changes expand outside
 * the allocated strips or cover more than half the bitmap.
 */
export function paintStripLayoutDirty(
  inks: readonly HTMLCanvasElement[],
  shadows: readonly HTMLCanvasElement[],
  layout: CanvasLayout,
  previous: Bitmap,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
): DirtyPaintOutcome {
  const { width: bw, height: bh } = bitmap;
  if (previous.width !== bw || previous.height !== bh) return 'full';
  if (!layout.strips.length || inks.length < layout.strips.length) return 'full';

  for (let i = 0; i < layout.strips.length; i++) {
    const strip = layout.strips[i];
    if (
      inks[i].width !== strip.ink.w ||
      inks[i].height !== strip.ink.h ||
      shadows[i].width !== strip.shadow.w ||
      shadows[i].height !== strip.shadow.h
    ) {
      return 'full';
    }
  }

  const { device: d, margin: m } = geo;
  const rowsBeyondShadowReach = Math.ceil((2 * m) / d) + 1;
  const boxes = changedBoxes(previous, bitmap, rowsBeyondShadowReach);
  if (!boxes.length) return 'noop';
  if (boxesArea(boxes) > bw * bh * FULL_PAINT_AREA_SHARE) return 'full';

  for (const box of boxes) {
    if (!boxInsideLayout(box, bitmap, layout)) return 'full';
  }

  const rgba = resolveRgba(colors.shadow);
  const packedShadow = packRgba(rgba[0], rgba[1], rgba[2], 255);

  for (let i = 0; i < layout.strips.length; i++) {
    const strip = layout.strips[i];
    const ctx = inks[i].getContext('2d');
    const sctx = shadows[i].getContext('2d');
    if (!ctx || !sctx) continue;
    for (const box of boxes) {
      const boxRect: DeviceRect = {
        x: box.x0 * d,
        y: box.y0 * d,
        w: (box.x1 - box.x0 + 1) * d,
        h: (box.y1 - box.y0 + 1) * d,
      };
      const inkClip = intersectRect(boxRect, strip.ink);
      const recast: DeviceRect = {
        x: boxRect.x - m,
        y: boxRect.y - m,
        w: boxRect.w + 2 * m,
        h: boxRect.h + 2 * m,
      };
      const shadowClip = intersectRect(recast, strip.shadow);
      if (!inkClip && !shadowClip) continue;

      const bounds = maskTileBoundsForRect(bitmap, geo, inkClip ?? shadowClip!, shadowClip);
      const uploaded = uploadMaskRegion(
        bitmap,
        bounds.x0,
        bounds.y0,
        bounds.w,
        bounds.h,
        packedShadow,
      );

      if (inkClip)
        paintInkRegion(ctx, bitmap, geo, colors, strip.ink, inkClip, undefined, uploaded);
      if (shadowClip)
        paintShadowRegion(sctx, bitmap, geo, colors, strip.shadow, shadowClip, uploaded);
    }
  }
  return 'painted';
}

/**
 * Paints `bitmap` as tiles onto a single ink/shadow canvas pair. `ink` receives
 * the tiles, `shadow` their shadow with the tiles themselves cut out, so the
 * shadow only darkens the gaps and the plane around the shape.
 */
export function paintTiles(
  ink: HTMLCanvasElement,
  shadow: HTMLCanvasElement,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
  reveal?: RevealState,
  withShadow = true,
): void {
  const width = paintedLength(bitmap.width, geo);
  const height = paintedLength(bitmap.height, geo);
  const rect: DeviceRect = { x: -geo.margin, y: -geo.margin, w: width, h: height };
  const strip: CanvasStrip = { ink: rect, shadow: rect };
  const layout: CanvasLayout = {
    bounds: { x0: 0, y0: 0, x1: bitmap.width - 1, y1: bitmap.height - 1, litCount: 0 },
    hole: null,
    strips: [strip],
  };
  paintStripLayout([ink], [shadow], layout, bitmap, geo, colors, reveal, withShadow);
}

/**
 * Repaints only what changed between two bitmaps of the same size, painted
 * with the same geometry and colours: the tiles in the changed box, and the
 * shadow within reach of it. Returns false when it cannot help, so the caller
 * paints in full.
 */
export function paintTilesDirty(
  ink: HTMLCanvasElement,
  shadow: HTMLCanvasElement,
  previous: Bitmap,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
): boolean {
  const width = paintedLength(bitmap.width, geo);
  const height = paintedLength(bitmap.height, geo);
  const rect: DeviceRect = { x: -geo.margin, y: -geo.margin, w: width, h: height };
  const layout: CanvasLayout = {
    bounds: { x0: 0, y0: 0, x1: bitmap.width - 1, y1: bitmap.height - 1, litCount: 0 },
    hole: null,
    strips: [{ ink: rect, shadow: rect }],
  };
  return paintStripLayoutDirty([ink], [shadow], layout, previous, bitmap, geo, colors) !== 'full';
}

export { canvasStrips };
