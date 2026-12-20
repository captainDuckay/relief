import { IconName, PatternName, Stroke, smoothStroke } from '../../../../lib/relief';

export const PALETTE_CELL = 16;
export const PALETTE_COLUMNS = 2;
export const PALETTE_ROWS = 4;
export const SWATCH_WIDTH = 18;
export const SWATCH_HEIGHT = 12;

export const PAINT_TOOLS: readonly IconName[] = [
  'pointer',
  'type',
  'pen',
  'sparkle',
  'star',
  'heart',
  'search',
  'trash',
];
export const PEN_TOOL = PAINT_TOOLS.indexOf('pen');

export const SWATCHES: readonly PatternName[] = [
  'solid',
  'dark',
  'gray',
  'light',
  'dust',
  'stripes',
  'lines',
];
export const START_SWATCH = 2;
export const PICKED_SWATCH = 5;

const HELLO_STRETCH_X = 1.45;
const HELLO_OFFSET_X = 6;
const HELLO_OFFSET_Y = 4;

const HELLO_POINTS: Stroke = (
  [
    [4, 44],
    [10, 30],
    [16, 14],
    [18, 8],
    [16, 6],
    [13, 10],
    [11, 24],
    [9, 46],
    [11, 40],
    [15, 33],
    [20, 32],
    [22, 36],
    [21, 46],
    [24, 44],
    [28, 40],
    [34, 37],
    [35, 33],
    [32, 31],
    [27, 34],
    [26, 41],
    [29, 46],
    [35, 45],
    [39, 40],
    [44, 28],
    [48, 14],
    [48, 8],
    [45, 8],
    [43, 14],
    [42, 30],
    [42, 44],
    [45, 47],
    [50, 44],
    [54, 28],
    [58, 14],
    [58, 8],
    [55, 8],
    [53, 14],
    [52, 30],
    [52, 44],
    [55, 47],
    [60, 44],
    [64, 38],
    [66, 33],
    [71, 31],
    [75, 34],
    [74, 42],
    [69, 46],
    [65, 43],
    [66, 36],
    [71, 32],
    [77, 32],
    [82, 31],
  ] as const
).map(([x, y]) => [x * HELLO_STRETCH_X + HELLO_OFFSET_X, y + HELLO_OFFSET_Y] as const);
export const HELLO: readonly Stroke[] = [smoothStroke(HELLO_POINTS)];
