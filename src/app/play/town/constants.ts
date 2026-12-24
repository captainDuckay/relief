import { Bitmap } from '../../../lib/relief';

export const FIRST_RESIDENTS = 14;
export const MOST_RESIDENTS = 60;

export const TOWN_USES: readonly string[] = [
  'Everyone reading a page, on the line they are at',
  'An empty state that is not empty',
  'A status page: when all is well, they sleep',
];

/** What someone wears, by their number. */
export const HEADS: readonly Bitmap[] = [
  ['.....', '.###.', '.###.', '..#..'],
  ['.###.', '#####', '.###.', '..#..'],
  ['.....', '####.', '####.', '#.#..'],
  ['..#..', '.###.', '.###.', '..#..'],
].map((rows) => Bitmap.fromRows(rows));

export const WALKING: readonly Bitmap[] = [
  ['#####', '#.#.#', '.###.', '.#.#.', '#...#'],
  ['.###.', '.###.', '.###.', '.##..', '.##..'],
].map((rows) => Bitmap.fromRows(rows));

export const CLIMBING: readonly Bitmap[] = [
  ['####.', '..#.#', '.###.', '##.#.', '...#.'],
  ['.####', '#.#..', '.###.', '.#.##', '.#...'],
].map((rows) => Bitmap.fromRows(rows));

/** Waving starts beside the head, so these are as tall as the whole person. */
export const WAVING: readonly Bitmap[] = [
  ['.....', '....#', '....#', '....#', '####.', '#.#..', '.###.', '.#.#.', '.#.#.'],
  ['.....', '.....', '....#', '....#', '####.', '#.#..', '.###.', '.#.#.', '.#.#.'],
].map((rows) => Bitmap.fromRows(rows));

export const SITTING = Bitmap.fromRows(['.###.', '#.#.#', '.####', '....#']);

export const SLEEPING = Bitmap.fromRows(['.........', '##.#####.', '##.######']);

export const FLOATING = Bitmap.fromRows(['#####', '..#..', '.###.', '.#.#.', '#...#']);

export const UMBRELLA = Bitmap.fromRows([
  '...###...',
  '.#######.',
  '#########',
  '#...#...#',
  '....#....',
]);

export const SNORE = Bitmap.fromRows(['####', '..#.', '.#..', '####']);
