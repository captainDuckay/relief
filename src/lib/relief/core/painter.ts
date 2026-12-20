import { QUIET_INK } from './constants';
import {
  boxesArea,
  changedBoxes,
  paintedLength,
  quietInk,
  revealOrder,
  revealScale,
} from './functions';
import { RevealState, TileColors, TileGeometry } from './models';
import { Bitmap } from './raster';

const DEFAULT_PITCH_PX = 3;
/** Share of the ink's step from the plane that quiet ink keeps, unless the theme says otherwise. */
const DEFAULT_QUIET_SHARE = 0.8;
/** Height of the monument tier's bevel bands, as a share of the tile. */
const BEVEL_SHARE = 0.08;
/** Tiles are drawn this far past the canvas edge so only their shadow lands on it. */
const OFFSCREEN_GAP_PX = 64;
/** Past this share of the bitmap changed, a full paint is as cheap as a partial one. */
const FULL_PAINT_AREA_SHARE = 0.5;
/** The cast shadow is blurred at this fraction of a tile's device pixels. */
const CAST_RESOLUTION_DIVISOR = 4;
const CAST_CANVAS_GAP_PX = 16;

/** A rectangle of canvas, in device pixels. */
interface CanvasRegion {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function readTileColors(element: Element): TileColors {
  const style = getComputedStyle(element);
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

export function readPitch(element: Element, fallback = DEFAULT_PITCH_PX): number {
  const value = parseFloat(getComputedStyle(element).getPropertyValue('--rl-pitch'));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function readSupersample(element: Element): number {
  const value = parseFloat(getComputedStyle(element).getPropertyValue('--rl-supersample'));
  return Number.isFinite(value) && value > 0 ? value : 1;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

/** The fill and bevels of one ink. */
interface InkColors {
  readonly ink: string;
  readonly highlight: string;
  readonly lowlight: string;
}

/** One tile, drawn once per geometry and colour, then stamped everywhere. */
function tileSprite(geo: TileGeometry, colors: InkColors): HTMLCanvasElement {
  const key = `${geo.device}|${geo.gap}|${geo.radius}|${geo.tier}|${colors.ink}|${colors.highlight}|${colors.lowlight}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const size = geo.device - geo.gap;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext('2d')!;
  ctx.fillStyle = colors.ink;
  if (geo.radius > 0) {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, geo.radius);
    ctx.fill();
  } else {
    ctx.fillRect(0, 0, size, size);
  }
  if (geo.tier === 'monument') {
    const band = Math.max(1, Math.round(geo.device * BEVEL_SHARE));
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = colors.highlight;
    ctx.fillRect(0, 0, size, band);
    ctx.fillStyle = colors.lowlight;
    ctx.fillRect(0, size - band, size, band);
  }
  spriteCache.set(key, sprite);
  return sprite;
}

/** A sprite for each ink a pixel can hold, indexed by its value. */
function tileSprites(geo: TileGeometry, colors: TileColors): readonly HTMLCanvasElement[] {
  const sprite = tileSprite(geo, colors);
  const sprites = [sprite, sprite];
  sprites[QUIET_INK] = tileSprite(geo, {
    ink: colors.quiet,
    highlight: colors.quietHighlight,
    lowlight: colors.quietLowlight,
  });
  return sprites;
}

function sizeCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  geo: TileGeometry,
): void {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const style = canvas.style;
  style.width = `${width / geo.deviceScale}px`;
  style.height = `${height / geo.deviceScale}px`;
  style.left = style.top = `${-geo.margin / geo.deviceScale}px`;
}

function resetContext(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}

function clip(ctx: CanvasRenderingContext2D, region: CanvasRegion): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(region.x, region.y, region.w, region.h);
  ctx.clip();
}

/** Grows a region by `by` on every side, kept within a canvas. */
function grow(region: CanvasRegion, by: number, width: number, height: number): CanvasRegion {
  const x = Math.max(0, region.x - by);
  const y = Math.max(0, region.y - by);
  return {
    x,
    y,
    w: Math.min(width, region.x + region.w + by) - x,
    h: Math.min(height, region.y + region.h + by) - y,
  };
}

/**
 * Paints `bitmap` as tiles. `ink` receives the tiles, `shadow` their shadow
 * with the tiles themselves cut out, so the shadow only darkens the gaps and
 * the plane around the shape.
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
  sizeCanvas(ink, width, height, geo);
  sizeCanvas(shadow, width, height, geo);

  const ctx = ink.getContext('2d');
  const sctx = shadow.getContext('2d');
  // No 2D canvas (server rendering, jsdom): leave the tiles unpainted.
  if (!ctx || !sctx) return;
  resetContext(ctx);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;

  const sprites = tileSprites(geo, colors);
  const size = geo.device - geo.gap;
  const inset = Math.floor(geo.gap / 2);
  const progress = reveal?.progress ?? 1;
  const animating = progress < 1 && reveal !== undefined && reveal.direction !== 'none';

  const { width: bw, height: bh, data } = bitmap;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const value = data[y * bw + x];
      if (!value) continue;
      const sprite = sprites[value];
      const px = geo.margin + x * geo.device + inset;
      const py = geo.margin + y * geo.device + inset;
      if (!animating) {
        ctx.drawImage(sprite, px, py);
        continue;
      }
      const scale = revealScale(progress, revealOrder(x, y, bw, bh, reveal.direction));
      if (scale <= 0) continue;
      const d = size * scale;
      ctx.drawImage(sprite, px + (size - d) / 2, py + (size - d) / 2, d, d);
    }
  }

  resetContext(sctx);
  sctx.clearRect(0, 0, width, height);
  // Blurring a large canvas is the most expensive step: arriving tiles skip
  // it, and the shadow is cast once they have landed.
  if (!withShadow) return;
  const whole: CanvasRegion = { x: 0, y: 0, w: width, h: height };
  castShadows(
    sctx,
    ink,
    cellMask(bitmap, geo, width, height, whole),
    geo,
    colors,
    whole,
    width + OFFSCREEN_GAP_PX,
  );
  sctx.globalCompositeOperation = 'destination-out';
  sctx.drawImage(ink, 0, 0);
  sctx.globalCompositeOperation = 'source-over';
}

/**
 * Repaints only what changed between two bitmaps of the same size, painted
 * with the same geometry and colours: the tiles in the changed box, and the
 * shadow within reach of it. A hand sweeping across a dial or a handle
 * sliding along a track then costs a fraction of a full paint, which matters
 * most for the blur. Returns false when it cannot help, so the caller paints
 * in full.
 */
export function paintTilesDirty(
  ink: HTMLCanvasElement,
  shadow: HTMLCanvasElement,
  previous: Bitmap,
  bitmap: Bitmap,
  geo: TileGeometry,
  colors: TileColors,
): boolean {
  const { width: bw, height: bh, data } = bitmap;
  if (previous.width !== bw || previous.height !== bh) return false;
  const width = paintedLength(bw, geo);
  const height = paintedLength(bh, geo);
  if (
    ink.width !== width ||
    ink.height !== height ||
    shadow.width !== width ||
    shadow.height !== height
  )
    return false;

  const { device: d, margin: m } = geo;
  const rowsBeyondShadowReach = Math.ceil((2 * m) / d) + 1;
  const boxes = changedBoxes(previous, bitmap, rowsBeyondShadowReach);
  if (!boxes.length) return true;
  if (boxesArea(boxes) > bw * bh * FULL_PAINT_AREA_SHARE) return false;

  const ctx = ink.getContext('2d');
  const sctx = shadow.getContext('2d');
  if (!ctx || !sctx) return true;
  const sprites = tileSprites(geo, colors);
  const inset = Math.floor(geo.gap / 2);

  // Ink first, for every box: the shadows below are cast from it.
  resetContext(ctx);
  const regions = boxes.map(({ x0, y0, x1, y1 }): CanvasRegion => {
    const region = { x: m + x0 * d, y: m + y0 * d, w: (x1 - x0 + 1) * d, h: (y1 - y0 + 1) * d };
    clip(ctx, region);
    ctx.clearRect(region.x, region.y, region.w, region.h);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const value = data[y * bw + x];
        if (value) ctx.drawImage(sprites[value], m + x * d + inset, m + y * d + inset);
      }
    }
    ctx.restore();
    return region;
  });

  // Everything within the shadow's reach of a change is recast, from the
  // tiles within reach of that.
  const away = width + OFFSCREEN_GAP_PX;
  for (const region of regions) {
    const recast = grow(region, m, width, height);
    const casters = grow(recast, m, width, height);
    resetContext(sctx);
    clip(sctx, recast);
    sctx.clearRect(recast.x, recast.y, recast.w, recast.h);
    castShadows(
      sctx,
      ink,
      cellMask(bitmap, geo, width, height, casters),
      geo,
      colors,
      casters,
      away,
    );
    sctx.globalCompositeOperation = 'destination-out';
    const { x, y, w, h } = recast;
    sctx.drawImage(ink, x, y, w, h, x, y, w, h);
    sctx.restore();
  }
  sctx.globalCompositeOperation = 'source-over';
  return true;
}

function clearShadowState(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

/**
 * Casts both shadows of the tiles in a region of `ink` onto `sctx`: first the
 * broad shadow the layer throws onto the plane, then the tight contact shadow
 * under each tile. The tiles are drawn `away` pixels off-canvas so only their
 * shadows land; the caller cuts the tiles themselves out afterwards.
 */
function castShadows(
  sctx: CanvasRenderingContext2D,
  ink: HTMLCanvasElement,
  cells: HTMLCanvasElement,
  geo: TileGeometry,
  colors: TileColors,
  region: CanvasRegion,
  away: number,
): void {
  const { x, y, w, h } = region;
  castPass(sctx, ink, geo, colors, region);
  // The cast shadow lands on the plane, never in the gaps inside a shape:
  // those keep only the contact shadow, so the grid stays crisp.
  if (colors.cast > 0) {
    sctx.globalAlpha = 1;
    sctx.shadowColor = 'transparent';
    sctx.globalCompositeOperation = 'destination-out';
    sctx.drawImage(cells, x, y, w, h, x, y, w, h);
    sctx.globalCompositeOperation = 'source-over';
  }
  sctx.globalAlpha = 1;
  sctx.shadowColor = colors.shadow;
  sctx.shadowBlur = geo.shadowBlur;
  sctx.shadowOffsetX = geo.shadowX + away;
  sctx.shadowOffsetY = geo.shadowY;
  sctx.drawImage(ink, x, y, w, h, x - away, y, w, h);
  sctx.globalAlpha = 1;
  clearShadowState(sctx);
}

let cellCanvas: HTMLCanvasElement | undefined;

/**
 * A mask of every lit cell of `bitmap`, gaps included, on a canvas laid out
 * like the tile canvases. Only the cells that touch the region are drawn.
 * One canvas is shared and reused, since each paint uses it at once.
 */
function cellMask(
  bitmap: Bitmap,
  geo: TileGeometry,
  width: number,
  height: number,
  region: CanvasRegion,
): HTMLCanvasElement {
  cellCanvas ??= document.createElement('canvas');
  if (cellCanvas.width < width || cellCanvas.height < height) {
    cellCanvas.width = Math.max(cellCanvas.width, width);
    cellCanvas.height = Math.max(cellCanvas.height, height);
  }
  const ctx = cellCanvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(region.x, region.y, region.w, region.h);
  ctx.fillStyle = '#000';
  const { device: d, margin: m } = geo;
  const { width: bw, height: bh, data } = bitmap;
  const x0 = Math.max(0, Math.floor((region.x - m) / d));
  const x1 = Math.min(bw, Math.ceil((region.x + region.w - m) / d));
  const y0 = Math.max(0, Math.floor((region.y - m) / d));
  const y1 = Math.min(bh, Math.ceil((region.y + region.h - m) / d));
  for (let y = y0; y < y1; y++) {
    let x = x0;
    while (x < x1) {
      if (!data[y * bw + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < x1 && data[y * bw + x]) x++;
      ctx.fillRect(m + start * d, m + y * d, (x - start) * d, d);
    }
  }
  return cellCanvas;
}

let castCanvas: HTMLCanvasElement | undefined;

/**
 * The cast shadow is so soft that full resolution is wasted on it: it is
 * blurred on a canvas a few times smaller and scaled back up, which looks
 * the same and costs a fraction of the time.
 */
function castPass(
  sctx: CanvasRenderingContext2D,
  ink: HTMLCanvasElement,
  geo: TileGeometry,
  colors: TileColors,
  region: CanvasRegion,
): void {
  const alpha = Math.min(1, colors.cast);
  const { x: fx, y: fy, w: fw, h: fh } = region;
  if (alpha <= 0 || fw <= 0 || fh <= 0) return;
  const k = Math.max(1, Math.floor(geo.device / CAST_RESOLUTION_DIVISOR));
  const w = Math.ceil(fw / k);
  const h = Math.ceil(fh / k);
  const away = w + CAST_CANVAS_GAP_PX;
  castCanvas ??= document.createElement('canvas');
  if (castCanvas.width < w + away || castCanvas.height < h) {
    castCanvas.width = Math.max(castCanvas.width, w + away);
    castCanvas.height = Math.max(castCanvas.height, h);
  }
  const ctx = castCanvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.shadowColor = colors.shadow;
  ctx.shadowBlur = geo.castBlur / k;
  ctx.shadowOffsetX = geo.castX / k + away;
  ctx.shadowOffsetY = geo.castY / k;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ink, fx, fy, fw, fh, -away, 0, fw / k, fh / k);
  clearShadowState(ctx);
  sctx.save();
  sctx.globalAlpha = alpha;
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(castCanvas, 0, 0, w, h, fx, fy, w * k, h * k);
  sctx.restore();
}
