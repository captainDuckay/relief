import type { IconName } from './icons';
import type { Bitmap } from './raster';
import type { Ink, PieceKind, PixelInk, RevealDirection, TextDirection, Tier } from './types';

/** A position in viewport CSS pixels. Pointer and mouse events fit it. */
export interface ClientPoint {
  readonly clientX: number;
  readonly clientY: number;
}

/** A box in viewport CSS pixels. The result of `getBoundingClientRect()` fits it. */
export interface ClientBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A size in bitmap pixels, one tile each. A Bitmap fits it. */
export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** A position in bitmap pixels; fractional, so the pixel under it is the floor of each axis. */
export interface PixelPoint {
  readonly x: number;
  readonly y: number;
}

/** An inclusive box of bitmap pixels. */
export interface PixelBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Tight lit bounds of a bitmap and how many tiles are lit inside it. */
export interface LitBounds extends PixelBox {
  readonly litCount: number;
}

/** A rectangle in bitmap-aligned device pixels, where bitmap pixel (0, 0) sits at (0, 0). */
export interface DeviceRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** One non-overlapping strip of a bitmap's ink and shadow canvases. */
export interface CanvasStrip {
  readonly ink: DeviceRect;
  readonly shadow: DeviceRect;
}

/** How a bitmap's canvases are partitioned: empty, one tight pair, or four disjoint edge strips. */
export interface CanvasLayout {
  readonly bounds: LitBounds | null;
  readonly hole: PixelBox | null;
  readonly strips: readonly CanvasStrip[];
}

/** A 1D normalised Gaussian kernel centred at `radius`. */
export interface GaussianKernel {
  readonly weights: Float32Array;
  readonly radius: number;
}

/** Style properties read from CSS once per environment version. */
export interface PaintStyle {
  readonly pitch: number;
  readonly supersample: number;
  readonly colors: TileColors;
}

export interface TileGeometry {
  /** Device pixels per tile, snapped to a whole number. */
  readonly device: number;
  /** Device pixels per CSS pixel (device pixel ratio × supersampling). */
  readonly deviceScale: number;
  /** Size of one tile in CSS pixels, after snapping. */
  readonly cssTile: number;
  readonly tier: Tier;
  /** Device pixels of empty space between neighbouring tiles. */
  readonly gap: number;
  /** Corner radius of a tile, in device pixels. */
  readonly radius: number;
  /**
   * The shadow: soft, thrown by the whole layer onto the plane below it. It is
   * what makes a layer look lifted off the plane.
   */
  readonly shadowBlur: number;
  readonly shadowX: number;
  readonly shadowY: number;
  /** Device pixels of canvas around the bitmap, so shadows are not cut off. */
  readonly margin: number;
}

export interface TileColors {
  /** Fill of a tile. Blended into the plane, so it is usually a neutral gray. */
  readonly ink: string;
  /** Top bevel at the monument tier. */
  readonly highlight: string;
  /** Bottom bevel at the monument tier. */
  readonly lowlight: string;
  /** Quiet ink, for secondary text: the same three, a smaller step from the plane. */
  readonly quiet: string;
  readonly quietHighlight: string;
  readonly quietLowlight: string;
  readonly shadow: string;
}

export interface RevealState {
  /** 0 = nothing shown, 1 = fully arrived. */
  readonly progress: number;
  readonly direction: RevealDirection;
}

export interface Glyph {
  readonly width: number;
  readonly bitmap: Bitmap;
  /** Rows it reaches above the cap line: 1 for the scripts that need twelve rows. */
  readonly rise: number;
}

export interface TextStyle {
  /** Size of the font in pixels. */
  readonly size: number;
  readonly weight: number;
}

/** Text painted large with an ordinary font, with room around it so that nothing is cut off. */
export interface PaintedText {
  readonly width: number;
  readonly height: number;
  /** Rows from the top down to the line the letters stand on. */
  readonly baseline: number;
  /** Red, green, blue and alpha for each pixel, row by row. Transparent where there is no ink. */
  readonly data: Uint8ClampedArray;
}

/** The box around painted ink, in pixels. */
export interface InkBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Where a grid of tiles lies on painted text, in pixels. */
export interface FittingGrid {
  readonly left: number;
  readonly top: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
}

/** A part of a text that is drawn in one go. */
export interface TextPiece {
  readonly text: string;
  readonly kind: PieceKind;
  /** Where it sits in the text it comes from, in code units. */
  readonly start: number;
  readonly end: number;
  readonly direction: TextDirection;
}

export interface PlacedPiece extends TextPiece {
  readonly x: number;
  readonly glyph: Glyph;
}

/** A line of text, its pieces placed from left to right. */
export interface TextLayout {
  readonly pieces: readonly PlacedPiece[];
  readonly width: number;
  readonly rise: number;
}

export interface DrawTextOptions {
  ink?: Ink;
  /** Only pixels with x inside [clipLeft, clipRight) are drawn. */
  clipLeft?: number;
  clipRight?: number;
  underline?: boolean;
}

export interface ContentOptions {
  label: string;
  icon?: IconName | null;
  /** Top of the content box; icons are centred on the cap height. */
  capTop: number;
  x: number;
  ink: PixelInk;
  halo?: boolean;
  gap?: number;
}
