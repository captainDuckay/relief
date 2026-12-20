import { FileColumn } from './models';

/** Height of a file's row. */
export const ROW_HEIGHT_TILES = 16;

/** Height of the column headers. */
export const HEADER_HEIGHT_TILES = 15;

/** Below this width the Kind column steps aside for the names. */
export const NARROW_WIDTH_TILES = 170;

/** The narrowest the list draws, however little room it has. */
export const MIN_WIDTH_TILES = 100;

export const KIND_COLUMN: FileColumn = { id: 'kind', label: 'Kind', at: 0.46 };

export const FILE_COLUMNS: readonly FileColumn[] = [
  { id: 'name', label: 'Name', at: 0 },
  KIND_COLUMN,
  { id: 'size', label: 'Size', at: 0.86, right: true },
];
