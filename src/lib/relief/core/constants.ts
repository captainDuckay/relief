import type { CursorName } from './icons';
import type { Pattern } from './types';

export const PATTERNS = {
  solid: [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
  /** 50% checkerboard, the classic "gray". */
  gray: [0xaa, 0x55, 0xaa, 0x55, 0xaa, 0x55, 0xaa, 0x55],
  /** 25% sparse dots. */
  light: [0x88, 0x00, 0x22, 0x00, 0x88, 0x00, 0x22, 0x00],
  /** 12.5% even sparser dots. */
  dust: [0x80, 0x00, 0x00, 0x00, 0x08, 0x00, 0x00, 0x00],
  /** 75%: the inverse of light. */
  dark: [0x77, 0xff, 0xdd, 0xff, 0x77, 0xff, 0xdd, 0xff],
  /** Diagonal stripes rising to the right. */
  stripes: [0x11, 0x22, 0x44, 0x88, 0x11, 0x22, 0x44, 0x88],
  /** Horizontal lines on every other row. */
  lines: [0xff, 0x00, 0xff, 0x00, 0xff, 0x00, 0xff, 0x00],
} as const satisfies Record<string, Pattern>;

/** A lit pixel painted in quiet ink: a lighter step of the plane, for secondary text. */
export const QUIET_INK = 2;

/** The smallest tile, in device pixels: three of ink and one of space. */
export const MIN_TILE_DEVICE_PX = 4;

/** Device pixels at which each tier above the grid begins. */
export const TIER_THRESHOLDS = { relief: 10, monument: 18 } as const;

/** The largest canvas side, in device pixels. Bigger planes give up supersampling first. */
export const MAX_CANVAS = 4096;

export const FONT_METRICS = {
  /** Rows from the cap line to the baseline. */
  ascent: 8,
  /** Rows below the baseline. */
  descent: 2,
  /** Total glyph box height. */
  glyphHeight: 10,
  /** Baseline-to-baseline distance for running text. */
  lineHeight: 13,
  /** Pixels between letters. */
  tracking: 1,
} as const;

/** Rows of a Relief Micro digit. */
export const MICRO_HEIGHT = 5;

/** Side of a Relief icon, in pixels. */
export const ICON_SIZE = 12;

/** Side of a desktop icon, in pixels. */
export const BIG_ICON_SIZE = 32;

/** Pixels kept free around every focusable control, for its focus ring. */
export const FOCUS_MARGIN = 2;

/** Where each cursor's hot spot sits, in its own pixels. */
export const CURSOR_HOTSPOTS: Record<CursorName, readonly [number, number]> = {
  arrow: [0, 0],
  text: [3, 7],
  pointer: [5, 0],
  pen: [1, 13],
};
