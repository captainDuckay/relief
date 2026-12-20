import { haloText } from '../core/draw';
import { drawText, measureText } from '../core/font';
import { PATTERNS } from '../core/constants';
import { Bitmap } from '../core/raster';
import { YEAR_COLUMNS, YEARS_PER_PAGE } from './constants';
import { CalendarDay, DateRange, DayGridDrawing, GridPlacement, YearGridDrawing } from './models';

const DAYS_PER_WEEK = 7;
const CELL = 20;
const HEAD = 14;
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const GRID_WIDTH = DAYS_PER_WEEK * CELL;
const DISC_RADIUS = 9;
const RING_INNER = 8;
const FOCUS_RING = { outer: 10, inner: 9 } as const;
const DIGIT_HALF_HEIGHT = 4;

const YEAR_ROWS = YEARS_PER_PAGE / YEAR_COLUMNS;
const YEAR_ROW_HEIGHT = 22;
const YEAR_PILL_INSET = { x: 4, y: 3 } as const;
const FOCUS_OUTSET = 2;
const GLYPH_HEIGHT = 8;

const DAY_KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -DAYS_PER_WEEK,
  ArrowDown: DAYS_PER_WEEK,
};
const MONTH_KEY_STEPS: Readonly<Record<string, number>> = { PageUp: -1, PageDown: 1 };

/** An ISO date string (yyyy-mm-dd) for a local date. */
export function toIso(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? new Date(+match[1], +match[2] - 1, +match[3]) : null;
}

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

export const addMonths = (date: Date, months: number): Date =>
  new Date(date.getFullYear(), date.getMonth() + months, date.getDate());

export const sameMonth = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** The day a key moves keyboard focus to from `current`, or null for any other key. */
export function dayForKey(current: Date, key: string): Date | null {
  if (key in DAY_KEY_STEPS)
    return new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + DAY_KEY_STEPS[key],
    );
  if (key in MONTH_KEY_STEPS) return addMonths(current, MONTH_KEY_STEPS[key]);
  return null;
}

/** Monday-first offset of the month's first day. */
const leadingDays = (month: Date): number => (month.getDay() + 6) % DAYS_PER_WEEK;

const daysIn = (month: Date): number =>
  new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

/** The weeks the month's grid needs. */
export const weekRows = (month: Date): number =>
  Math.ceil((leadingDays(month) + daysIn(month)) / DAYS_PER_WEEK);

const dayGridHeight = (rows: number): number => HEAD + rows * CELL;

/** A day button's size, as percentages of the grid. */
export const dayCellSize = (rows: number): { width: number; height: number } => ({
  width: 100 / DAYS_PER_WEEK,
  height: (CELL / dayGridHeight(rows)) * 100,
});

/** The days of a month, placed in a Monday-first grid and named in `locale`. */
export function calendarDays(month: Date, locale: string): CalendarDay[] {
  const offset = leadingDays(month);
  const height = dayGridHeight(weekRows(month));
  return Array.from({ length: daysIn(month) }, (_, i) => {
    const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
    const slot = offset + i;
    const col = slot % DAYS_PER_WEEK;
    const row = Math.floor(slot / DAYS_PER_WEEK);
    return {
      iso: toIso(date),
      day: i + 1,
      col,
      row,
      left: (col / DAYS_PER_WEEK) * 100,
      top: ((HEAD + row * CELL) / height) * 100,
      label: date.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    };
  });
}

/** The range after a day is picked: the first pick starts a range, the second closes it, a third starts over. */
export function pickInRange({ start, end }: DateRange, day: string): DateRange {
  if (!start || end) return { start: day, end: '' };
  return day < start ? { start: day, end: start } : { start, end: day };
}

/** Whether a day lies strictly inside a closed range. ISO strings compare in date order. */
export const isBetween = (day: string, start: string, end: string): boolean =>
  !!start && !!end && day > start && day < end;

/** Each day lays its own stretch of band; the ends start at the disc's centre. */
function drawBand(b: Bitmap, d: DayGridDrawing, end: string, preview: boolean): void {
  for (const day of d.days) {
    if (day.iso < d.start || day.iso > end) continue;
    const y = HEAD + day.row * CELL + 1;
    const x0 = day.iso === d.start ? day.col * CELL + CELL / 2 : day.col * CELL;
    const x1 = day.iso === end ? day.col * CELL + CELL / 2 : (day.col + 1) * CELL;
    b.fillPattern(x0, y, x1 - x0, CELL - 2, preview ? PATTERNS.dust : PATTERNS.light);
    b.hline(x0, y, x1 - x0).hline(x0, y + CELL - 3, x1 - x0);
  }
}

function drawDay(b: Bitmap, d: DayGridDrawing, day: CalendarDay, end: string): void {
  const cx = day.col * CELL + CELL / 2;
  const cy = HEAD + day.row * CELL + CELL / 2;
  const text = `${day.day}`;
  const tx = Math.round(cx - measureText(text) / 2);
  const ty = Math.round(cy - DIGIT_HALF_HEIGHT);
  const chosen = day.iso === d.start || (d.range && day.iso === d.end);
  if (chosen) b.disc(cx, cy, DISC_RADIUS);
  else if (day.iso === d.today) b.ring(cx, cy, DISC_RADIUS, RING_INNER);
  else if (day.iso === d.hovered) {
    b.ring(cx, cy, DISC_RADIUS, RING_INNER);
    b.maskPattern(day.col * CELL, HEAD + day.row * CELL, CELL, CELL, PATTERNS.gray);
  }
  if (d.range && isBetween(day.iso, d.start, end)) haloText(b, text, tx, ty);
  else drawText(b, text, tx, ty, { ink: chosen ? 0 : 1 });
  if (day.iso === d.focusRing) b.ring(cx, cy, FOCUS_RING.outer, FOCUS_RING.inner);
}

/**
 * The month grid: weekday initials, the chosen day a solid disc, today a
 * ring, hover a dotted ring. In range mode the days between lie on a light
 * band; while the end is open the band reaches for the hovered day in dust.
 */
export function dayGridBitmap(d: DayGridDrawing): Bitmap {
  const b = new Bitmap(GRID_WIDTH, dayGridHeight(d.rows));
  WEEKDAYS.forEach((w, i) => drawText(b, w, i * CELL + Math.floor((CELL - measureText(w)) / 2), 1));
  b.dottedHline(0, HEAD - 3, b.width);
  const preview = d.range && !!d.start && !d.end && d.hovered > d.start;
  const end = d.end || (preview ? d.hovered : '');
  if (d.range && d.start && end) drawBand(b, d, end, preview);
  for (const day of d.days) drawDay(b, d, day, end);
  return b;
}

/** The years on a page that starts at `first`. */
export const yearsFrom = (first: number): number[] =>
  Array.from({ length: YEARS_PER_PAGE }, (_, i) => first + i);

/** A year button's hit area, as percentages of the year grid. */
export const yearPlacement = (slot: number): GridPlacement => ({
  left: ((slot % YEAR_COLUMNS) / YEAR_COLUMNS) * 100,
  top: (Math.floor(slot / YEAR_COLUMNS) / YEAR_ROWS) * 100,
  width: 100 / YEAR_COLUMNS,
  height: 100 / YEAR_ROWS,
});

/** Where an arrow key lands from a slot: past either end it turns the page. */
export function yearSlotForKey(slot: number, step: number): { pages: number; slot: number } {
  const next = slot + step;
  if (next < 0) return { pages: -1, slot: next + YEARS_PER_PAGE };
  if (next >= YEARS_PER_PAGE) return { pages: 1, slot: next - YEARS_PER_PAGE };
  return { pages: 0, slot: next };
}

/** Twelve years as pills: the shown year solid, this year in an outline, hover dotted. */
export function yearGridBitmap(d: YearGridDrawing): Bitmap {
  const columnWidth = GRID_WIDTH / YEAR_COLUMNS;
  const b = new Bitmap(GRID_WIDTH, YEAR_ROW_HEIGHT * YEAR_ROWS);
  d.years.forEach((year, i) => {
    const x0 = Math.round((i % YEAR_COLUMNS) * columnWidth) + YEAR_PILL_INSET.x;
    const y0 = Math.floor(i / YEAR_COLUMNS) * YEAR_ROW_HEIGHT + YEAR_PILL_INSET.y;
    const w = Math.round(columnWidth) - 2 * YEAR_PILL_INSET.x;
    const h = YEAR_ROW_HEIGHT - 2 * YEAR_PILL_INSET.y;
    const text = `${year}`;
    const chosen = year === d.shownYear;
    if (chosen) b.fillRound(x0, y0, w, h, h / 2);
    else if (year === d.thisYear) b.frameRound(x0, y0, w, h, h / 2);
    else if (year === d.hovered) {
      b.frameRound(x0, y0, w, h, h / 2);
      b.maskPattern(x0, y0, w, h, PATTERNS.gray);
    }
    const tx = x0 + Math.round((w - measureText(text)) / 2);
    const ty = y0 + Math.round((h - GLYPH_HEIGHT) / 2);
    drawText(b, text, tx, ty, { ink: chosen ? 0 : 1 });
    if (year === d.focusRing)
      b.frameRound(
        x0 - FOCUS_OUTSET,
        y0 - FOCUS_OUTSET,
        w + 2 * FOCUS_OUTSET,
        h + 2 * FOCUS_OUTSET,
        h / 2 + FOCUS_OUTSET,
      );
  });
  return b;
}
