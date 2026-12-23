import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { inkBlit, quietenText } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { wrappedIndex } from '../core/functions';
import { icon } from '../core/icons';
import { ClientBox, PixelSize } from '../core/models';
import { Bitmap } from '../core/raster';
import { CandidatePage, CandidatesLayout } from './models';
import { CandidateMove, PageStep } from './types';

const ROW_HEIGHT = 18;
const PAD_X = 6;
const PAD_Y = 3;
const NUMBER_WIDTH = 12;
const MIN_WIDTH = 64;
const PAGE_ROW_HEIGHT = 17;
const PAGE_ARROW_WIDTH = 20;
const SHADOW = 1;
/** Tiles between the text being typed and its list. */
const TEXT_GAP = 2;
const EDGE_MARGIN_PX = 4;

export function candidatesLayout({
  candidates,
  hasPrevious,
  hasNext,
}: CandidatePage): CandidatesLayout {
  const widest = Math.max(0, ...candidates.map(measureText));
  const hasPages = hasPrevious || hasNext;
  return {
    width: Math.max(MIN_WIDTH, 2 * PAD_X + NUMBER_WIDTH + widest),
    height: 2 * PAD_Y + candidates.length * ROW_HEIGHT + (hasPages ? PAGE_ROW_HEIGHT : 0),
    hasPages,
  };
}

/** A box in percent of the drawn list, for an element laid over it. */
const percentBox = (
  { width, height }: CandidatesLayout,
  x: number,
  y: number,
  w: number,
  h: number,
) => ({
  left: (x / (width + SHADOW)) * 100,
  top: (y / (height + SHADOW)) * 100,
  width: (w / (width + SHADOW)) * 100,
  height: (h / (height + SHADOW)) * 100,
});

export const candidateBox = (layout: CandidatesLayout, index: number): ClientBox =>
  percentBox(layout, 0, PAD_Y + index * ROW_HEIGHT, layout.width, ROW_HEIGHT);

export function pageArrowBox(layout: CandidatesLayout, step: PageStep): ClientBox {
  const x = layout.width - (step === 1 ? 1 : 2) * PAGE_ARROW_WIDTH;
  const y = layout.height - PAGE_ROW_HEIGHT - 1;
  return percentBox(layout, x, y, PAGE_ARROW_WIDTH, PAGE_ROW_HEIGHT);
}

/** The numbered choices in a frame with a hard shadow, the chosen one inverted, and the arrows to other pages. */
export function drawCandidates(page: CandidatePage, layout: CandidatesLayout): Bitmap {
  const { width, height, hasPages } = layout;
  const b = new Bitmap(width + SHADOW, height + SHADOW);
  b.frameRect(0, 0, width, height, 1);
  b.vline(width, 1, height);
  b.hline(1, height, width);
  page.candidates.forEach((candidate, i) => {
    const y = PAD_Y + i * ROW_HEIGHT;
    const isChosen = i === page.chosen;
    const ink = isChosen ? 0 : 1;
    const capTop = y + (ROW_HEIGHT - FONT_METRICS.ascent) / 2;
    if (isChosen) b.fillRect(1, y, width - 2, ROW_HEIGHT);
    drawText(b, String(i + 1), PAD_X, capTop, { ink });
    if (!isChosen) quietenText(b, PAD_X, capTop, NUMBER_WIDTH);
    drawText(b, candidate, PAD_X + NUMBER_WIDTH, capTop, { ink });
  });
  if (hasPages) {
    const top = height - PAGE_ROW_HEIGHT - 1;
    const iconTop = top + (PAGE_ROW_HEIGHT - ICON_SIZE) / 2 + 1;
    const inset = (PAGE_ARROW_WIDTH - ICON_SIZE) / 2;
    b.dottedHline(1, top, width - 2);
    if (page.hasPrevious) {
      inkBlit(b, icon('chevron-left'), width - 2 * PAGE_ARROW_WIDTH + inset, iconTop, 1);
    }
    if (page.hasNext)
      inkBlit(b, icon('chevron-right'), width - PAGE_ARROW_WIDTH + inset, iconTop, 1);
  }
  return b;
}

const TURNS = new Map<string, PageStep>([
  ['PageUp', -1],
  ['ArrowLeft', -1],
  ['PageDown', 1],
  ['ArrowRight', 1],
]);

/** What a key does in the list; null for a key that belongs to the text. */
export function candidateMove(
  key: string,
  { candidates, chosen }: Pick<CandidatePage, 'candidates' | 'chosen'>,
): CandidateMove | null {
  const count = candidates.length;
  if (!count) return null;
  if (/^[1-9]$/.test(key)) return +key <= count ? { do: 'pick', index: +key - 1 } : null;
  const step = TURNS.get(key);
  if (step) return { do: 'turn', step };
  switch (key) {
    case 'ArrowDown':
      return { do: 'choose', index: wrappedIndex(chosen, 1, count) };
    case 'ArrowUp':
      return { do: 'choose', index: wrappedIndex(chosen, -1, count) };
    case 'Enter':
      return { do: 'pick', index: chosen };
    case 'Escape':
      return { do: 'leave' };
    default:
      return null;
  }
}

/**
 * Where the list goes for the text at `at`, in CSS pixels: under it, or over
 * it where there is no room, and never past the edge of the window.
 */
export function placeCandidates(
  at: ClientBox,
  layout: CandidatesLayout,
  tileSize: number,
  viewport: PixelSize,
): { readonly left: number; readonly top: number } {
  const width = (layout.width + SHADOW) * tileSize;
  const height = (layout.height + SHADOW) * tileSize;
  const gap = TEXT_GAP * tileSize;
  const below = at.top + at.height + gap;
  const fits = below + height + EDGE_MARGIN_PX <= viewport.height;
  return {
    left: Math.max(0, Math.min(at.left, viewport.width - width - EDGE_MARGIN_PX)),
    top: fits ? below : Math.max(0, at.top - gap - height),
  };
}
