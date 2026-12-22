import { FOCUS_MARGIN, FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import {
  contentInk,
  contentWidth,
  dither,
  drawContent,
  inkBlit,
  patternIn,
  roundSides,
} from '../core/draw';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { BUTTON_SIZES } from '../button/constants';
import { PixelInk } from '../core/types';
import { ButtonSize } from '../button/types';
import { SplitButtonMetrics, SplitHalfState, SplitLeadDrawing, SplitMoreDrawing } from './models';

const SIZES: Record<ButtonSize, SplitButtonMetrics> = {
  sm: { ...BUTTON_SIZES.sm, inner: 2, more: 18 },
  md: { ...BUTTON_SIZES.md, inner: 2, more: 22 },
  lg: { ...BUTTON_SIZES.lg, inner: 3, more: 28 },
};
const LEAD_TRAILING_PAD_TRIM = 2;
const LEAD_MIN_TRAILING_PAD = 6;
/** Closed, the chevron sits a pixel left of centre to balance its tight inner corner. */
const CLOSED_CHEVRON_NUDGE = 1;
const FOCUS_OUTSET = 2;

export function flipVertical(source: Bitmap): Bitmap {
  const flipped = new Bitmap(source.width, source.height);
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (source.get(x, source.height - 1 - y)) flipped.set(x, y);
    }
  }
  return flipped;
}

const CHEVRON_DOWN = icon('chevron-down');
const CHEVRON_UP = flipVertical(CHEVRON_DOWN);

/** Draws one half: its shape, its fill, its content and, when keyboard-focused, its ring. */
function drawHalf(
  half: SplitHalfState,
  w: number,
  left: number,
  right: number,
  on: boolean,
  content: (b: Bitmap, ink: PixelInk, halo: boolean) => void,
): Bitmap {
  const { height } = SIZES[half.size];
  const m = FOCUS_MARGIN;
  const b = new Bitmap(w + 2 * m, height + 2 * m);
  const { variant } = half;
  const solid = variant === 'filled' || on || (half.pressed && !half.disabled);
  if (solid) roundSides(b, m, m, w, height, left, right);
  else {
    const pattern = variant === 'tonal' ? PATTERNS.light : half.hovered ? PATTERNS.dust : null;
    if (pattern) {
      const shape = new Bitmap(w, height);
      roundSides(shape, 0, 0, w, height, left, right);
      b.blit(patternIn(shape, pattern), m, m);
    }
    roundSides(b, m, m, w, height, left, right, 'frame');
  }
  if (half.disabled) dither(b, 0, 0, b.width, b.height);
  content(b, solid ? 0 : contentInk(half.disabled), variant === 'tonal' && !solid);
  if (half.focusVisible) {
    const ringW = w + 2 * FOCUS_OUTSET;
    const ringH = height + 2 * FOCUS_OUTSET;
    const ring = new Bitmap(ringW, ringH);
    roundSides(ring, 0, 0, ringW, ringH, left + FOCUS_OUTSET, right + FOCUS_OUTSET, 'frame');
    b.blit(ring, m - FOCUS_OUTSET, m - FOCUS_OUTSET);
  }
  return b;
}

/** Draws the leading half: the common action, round outside and tight beside the chevron. */
export function drawLeadHalf(lead: SplitLeadDrawing): Bitmap {
  const { height, pad, radius, inner } = SIZES[lead.size];
  const { label, icon: iconName } = lead;
  const trailingPad = Math.max(LEAD_MIN_TRAILING_PAD, pad - LEAD_TRAILING_PAD_TRIM);
  const w = contentWidth(label, iconName) + pad + trailingPad;
  const capTop = FOCUS_MARGIN + Math.floor((height - FONT_METRICS.ascent) / 2);
  return drawHalf(lead, w, radius, inner, false, (b, ink, halo) =>
    drawContent(b, { label, icon: iconName, x: FOCUS_MARGIN + pad, capTop, ink, halo }),
  );
}

/** Draws the chevron half. Open, it rounds into a pill of its own and the chevron turns over. */
export function drawMoreHalf(more: SplitMoreDrawing): Bitmap {
  const { height, radius, inner, more: w } = SIZES[more.size];
  const { open } = more;
  const left = open ? height / 2 : inner;
  const right = open ? height / 2 : radius;
  return drawHalf(more, w, left, right, open, (b, ink, halo) => {
    const x = FOCUS_MARGIN + Math.floor((w - ICON_SIZE) / 2) - (open ? 0 : CLOSED_CHEVRON_NUDGE);
    const y = FOCUS_MARGIN + Math.floor((height - ICON_SIZE) / 2);
    const glyph = open ? CHEVRON_UP : CHEVRON_DOWN;
    if (halo) b.blit(glyph.dilate(1), x - 1, y - 1, 'clear');
    inkBlit(b, glyph, x, y, ink);
  });
}
