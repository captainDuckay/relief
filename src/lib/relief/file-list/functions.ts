import { drawText, measureText, truncateText } from '../core/font';
import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { DragItem } from '../drag-drop/models';
import {
  FILE_COLUMNS,
  HEADER_HEIGHT_TILES,
  KIND_COLUMN,
  NARROW_WIDTH_TILES,
  ROW_HEIGHT_TILES,
} from './constants';
import { FileColumn, FileEntry, FileSort } from './models';
import { FileColumnId } from './types';

const COLUMN_INSET = 4;
const RIGHT_INSET = 6;
const TEXT_GAP = 6;
const ICON_TEXT_GAP = 5;
const HEADER_TEXT_TOP = 3;
const SORT_MARK_GAP = 4;
const SORT_MARK_WIDTH = 8;
const SORT_MARK_TOP = 5;
const ASCENDING_MARK = Bitmap.fromRows(['..#..', '.###.', '#####']);
const DESCENDING_MARK = Bitmap.fromRows(['#####', '.###.', '..#..']);
/** The widest size the Size column makes room for. */
const WIDEST_SIZE = '9999 K';
const NO_SIZE = '--';

const NAVIGATION_KEYS: Readonly<Partial<Record<string, (at: number, count: number) => number>>> = {
  ArrowDown: (at, count) => Math.min(count - 1, at + 1),
  ArrowUp: (at) => Math.max(0, at - 1),
  Home: () => 0,
  End: (_, count) => count - 1,
};

/** The files in the order of `sort`: numbers by value, everything else as text. */
export function sortFiles(files: readonly FileEntry[], sort: FileSort): readonly FileEntry[] {
  const direction = sort.descending ? -1 : 1;
  return [...files].sort((a, b) => {
    const x = a[sort.column] ?? '';
    const y = b[sort.column] ?? '';
    const order =
      typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return order * direction;
  });
}

/** Pressing a column's header: the same column again reverses, another sorts ascending by it. */
export const toggledSort = (sort: FileSort, column: FileColumnId): FileSort =>
  sort.column === column ? { column, descending: !sort.descending } : { column, descending: false };

/** The row that takes Tab: the selected one, or the first. */
export const focusableFileId = (files: readonly FileEntry[], selected: string): string =>
  files.some((file) => file.id === selected) ? selected : (files[0]?.id ?? '');

/** The row a navigation key moves to from `at`, or null for any other key. */
export function navigatedIndex(key: string, at: number, count: number): number | null {
  const move = NAVIGATION_KEYS[key];
  return move && count > 0 ? move(at, count) : null;
}

/** From one row to another, both included, in the order they are shown. */
export function rangeBetween(ids: readonly string[], from: string, to: string): readonly string[] {
  const ends = [ids.indexOf(from), ids.indexOf(to)].filter((at) => at >= 0);
  return ends.length ? ids.slice(Math.min(...ends), Math.max(...ends) + 1) : [];
}

/** The selection with one row added, or taken out when it was in it. */
export const withToggled = (selection: readonly string[], id: string): readonly string[] =>
  selection.includes(id) ? selection.filter((known) => known !== id) : [...selection, id];

export const isNarrow = (width: number): boolean => width < NARROW_WIDTH_TILES;

/** The columns there is room for. */
export const visibleColumns = (width: number): readonly FileColumn[] =>
  isNarrow(width) ? FILE_COLUMNS.filter((column) => column !== KIND_COLUMN) : FILE_COLUMNS;

/** What a sort button says to a screen reader. */
export function sortLabel(column: FileColumn, sort: FileSort): string {
  const order = sort.descending ? ', descending' : ', ascending';
  return `Sort by ${column.label}${sort.column === column.id ? order : ''}`;
}

/** What a dragged row carries: the file's name and icon, and the file itself as `data`. */
export const fileDragItem = (file: FileEntry): DragItem => ({
  id: file.id,
  label: file.name,
  icon: file.icon,
  data: file,
});

/** What a row says to a screen reader. */
export const fileDescription = (file: FileEntry): string =>
  `${file.name}, ${file.kind}${file.size ? `, ${file.size} K` : ''}`;

const columnX = (column: FileColumn, width: number): number =>
  Math.round(column.at * width) + COLUMN_INSET;

const rightAlignedX = (text: string, width: number): number =>
  width - RIGHT_INSET - measureText(text);

/** The column headers, the sorted one underlined with a triangle for its direction. */
export function drawFileListHeader(
  width: number,
  columns: readonly FileColumn[],
  sort: FileSort,
): Bitmap {
  const bitmap = new Bitmap(width, HEADER_HEIGHT_TILES);
  for (const column of columns) {
    const textWidth = measureText(column.label);
    const x = column.right ? rightAlignedX(column.label, width) : columnX(column, width);
    drawText(bitmap, column.label, x, HEADER_TEXT_TOP);
    if (column.id === sort.column) {
      bitmap.hline(x, HEADER_TEXT_TOP + FONT_METRICS.ascent + 2, textWidth);
      bitmap.blit(
        sort.descending ? DESCENDING_MARK : ASCENDING_MARK,
        column.right ? x - SORT_MARK_WIDTH : x + textWidth + SORT_MARK_GAP,
        SORT_MARK_TOP,
      );
    }
  }
  bitmap.hline(0, HEADER_HEIGHT_TILES - 1, width);
  return bitmap;
}

/** A file's row: its icon, name, kind and size; selected, it inverts. */
export function drawFileRow(file: FileEntry, width: number, selected: boolean): Bitmap {
  const bitmap = new Bitmap(width, ROW_HEIGHT_TILES);
  if (selected) bitmap.fillRect(0, 0, width, ROW_HEIGHT_TILES);
  const ink = selected ? 0 : 1;
  const capTop = Math.floor((ROW_HEIGHT_TILES - FONT_METRICS.ascent) / 2);
  bitmap.blit(
    icon(file.icon),
    COLUMN_INSET,
    Math.floor((ROW_HEIGHT_TILES - ICON_SIZE) / 2),
    selected ? 'clear' : 'or',
  );
  const nameX = COLUMN_INSET + ICON_SIZE + ICON_TEXT_GAP;
  const narrow = isNarrow(width);
  const kindX = columnX(KIND_COLUMN, width);
  const sizeX = rightAlignedX(WIDEST_SIZE, width);
  const nameRoom = (narrow ? sizeX : kindX) - TEXT_GAP - nameX;
  drawText(bitmap, truncateText(file.name, nameRoom), nameX, capTop, { ink });
  if (!narrow) {
    const kindRoom = sizeX - TEXT_GAP - kindX;
    drawText(bitmap, truncateText(file.kind, kindRoom), kindX, capTop, { ink });
  }
  const size = file.size === undefined ? NO_SIZE : `${file.size} K`;
  drawText(bitmap, size, rightAlignedX(size, width), capTop, { ink });
  return bitmap;
}
