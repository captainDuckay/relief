import { drawText, measureText } from '../core/font';
import { FONT_METRICS, ICON_SIZE, PATTERNS } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { SearchSuggestion } from './models';

const ROW_HEIGHT = 18;
const PAD_Y = 4;
const PAD_X = 8;
const MAX_ROWS = 6;
const PANEL_RADIUS = 6;
const HIGHLIGHT_RADIUS = 3;
const ICON_GAP = 6;
const DETAIL_GAP = 8;
const UNDERLINE_DROP = 2;

/** The text as it is matched: trimmed and lower case. */
export const normalizedQuery = (value: string): string => value.trim().toLowerCase();

/** Suggestions that contain the query, those that start with it first, at most a panel's worth. */
export function matchSuggestions(
  all: readonly SearchSuggestion[],
  query: string,
): readonly SearchSuggestion[] {
  if (!query) return all.slice(0, MAX_ROWS);
  const startsWith = (s: SearchSuggestion) => s.label.toLowerCase().startsWith(query);
  const contains = (s: SearchSuggestion) => s.label.toLowerCase().includes(query);
  return [...all.filter(startsWith), ...all.filter((s) => !startsWith(s) && contains(s))].slice(
    0,
    MAX_ROWS,
  );
}

/** The option the arrow keys move to: from none to the first or last, then round and round. */
export function cycleIndex(current: number, count: number, step: -1 | 1): number {
  if (current < 0) return step > 0 ? 0 : count - 1;
  return (current + step + count) % count;
}

export const panelHeight = (rows: number): number => PAD_Y * 2 + rows * ROW_HEIGHT;

/** Where an option's hit area sits on the panel, as percentages of its height. */
export function optionPlacement(row: number, rows: number): { top: number; height: number } {
  const height = panelHeight(rows);
  return {
    top: ((PAD_Y + row * ROW_HEIGHT) / height) * 100,
    height: (ROW_HEIGHT / height) * 100,
  };
}

/** The detail is the first thing to go when the row is narrow: the label is what is being searched for. */
function fittingDetail(item: SearchSuggestion, room: number): string {
  return item.detail && measureText(item.detail) + DETAIL_GAP <= room ? item.detail : '';
}

function drawOption(
  b: Bitmap,
  item: SearchSuggestion,
  y: number,
  query: string,
  active: boolean,
): void {
  const width = b.width;
  const ink = active ? 0 : 1;
  if (active) b.fillRound(2, y, width - 4, ROW_HEIGHT, HIGHLIGHT_RADIUS);
  b.blit(
    icon(item.icon ?? 'search'),
    PAD_X,
    y + (ROW_HEIGHT - ICON_SIZE) / 2,
    active ? 'clear' : 'or',
  );
  const tx = PAD_X + ICON_SIZE + ICON_GAP;
  const ty = y + Math.round((ROW_HEIGHT - FONT_METRICS.ascent) / 2);
  const detail = fittingDetail(item, width - PAD_X - tx - measureText(item.label));
  const detailWidth = detail ? measureText(detail) : 0;
  const clipRight = width - PAD_X - (detail ? detailWidth + DETAIL_GAP : 0);
  drawText(b, item.label, tx, ty, { ink, clipRight });
  const at = query ? item.label.toLowerCase().indexOf(query) : -1;
  if (at >= 0) {
    const ux = tx + (at > 0 ? measureText(item.label.slice(0, at)) + 1 : 0);
    const uw = measureText(item.label.slice(at, at + query.length));
    for (let x = ux; x < Math.min(ux + uw, clipRight); x++)
      b.set(x, ty + FONT_METRICS.ascent + UNDERLINE_DROP, ink);
  }
  if (detail) {
    const dx = width - PAD_X - detailWidth;
    drawText(b, detail, dx, ty, { ink });
    if (!active) b.maskPattern(dx, ty, detailWidth, FONT_METRICS.glyphHeight, PATTERNS.dark);
  }
}

/**
 * The suggestion panel: a rounded frame of rows, the part of each label that
 * matches the query underlined, and the active row inverted.
 */
export function suggestionPanelBitmap(
  width: number,
  items: readonly SearchSuggestion[],
  query: string,
  active: number,
): Bitmap {
  const height = panelHeight(items.length);
  const b = new Bitmap(width, height);
  b.frameRound(0, 0, width, height, PANEL_RADIUS, 1);
  items.forEach((item, i) => drawOption(b, item, PAD_Y + i * ROW_HEIGHT, query, i === active));
  return b;
}
