import { FONT_METRICS } from './constants';

/** Rows above a small letter, which a mark can use. */
const ROOM_ABOVE = 2;
const BLANK = '.';

/** Marks over a letter, by their combining character, from the cap line down. */
const ABOVE: Readonly<Record<string, readonly string[]>> = {
  '\u0300': ['##..', '.##.'],
  '\u0301': ['..##', '.##.'],
  '\u0302': ['.##.', '#..#'],
  '\u0303': ['.##.#', '#.##.'],
  '\u0304': ['####'],
  '\u0306': ['#..#', '.##.'],
  '\u0307': ['##'],
  '\u0308': ['##.##'],
  '\u030a': ['.##.', '.##.'],
  '\u030b': ['.##.##', '##.##.'],
  '\u030c': ['#..#', '.##.'],
};

/** Marks under a letter, from the baseline down. */
const BELOW: Readonly<Record<string, readonly string[]>> = {
  '\u0323': ['', '##'],
  '\u0326': ['.##', '.#.'],
  '\u0327': ['.##', '##.'],
  '\u0328': ['##.', '.##'],
};

/** The dot of i and j gives way to a mark. */
const DOTTED = 'ij';

/** A slanted mark would grow together with the stem of i or j, so it is one row there. */
const ABOVE_DOTTED: Readonly<Record<string, readonly string[]>> = {
  '\u0300': ['##..'],
  '\u0301': ['..##'],
};

const centred = (row: string, width: number): string =>
  row.padStart(row.length + Math.floor((width - row.length) / 2), BLANK).padEnd(width, BLANK);

const isBlank = (row: string): boolean => !row.includes('#');

/** Makes a tall letter lower by leaving out rows that repeat the one before, from the bottom up. */
function lowered(rows: readonly string[], height: number): string[] {
  const kept = [...rows];
  for (let row = kept.length - 1; row > 0 && kept.length > height; row--) {
    if (kept[row] === kept[row - 1]) kept.splice(row, 1);
  }
  return kept;
}

/**
 * A letter with its accents: the letter as drawn, with the marks in the rows
 * over and under it. Capitals and tall letters are drawn lower to make room.
 * Null when the character is not a letter with an accent, or `letter` has no
 * rows for it. A mark that is not known is left out.
 */
export function accentedRows(
  char: string,
  letter: (base: string) => readonly string[] | undefined,
): readonly string[] | null {
  const [base, ...marks] = char.normalize('NFD');
  const drawn = letter(base);
  if (!marks.length || !drawn) return null;
  const over = DOTTED.includes(base) ? { ...ABOVE, ...ABOVE_DOTTED } : ABOVE;
  const above = marks.map((mark) => over[mark]).find((rows) => !!rows) ?? [];
  const below = marks.map((mark) => BELOW[mark]).find((rows) => !!rows) ?? [];
  const width = Math.max(...[...drawn, ...above, ...below].map((row) => row.length));

  const blank = BLANK.repeat(width);
  const rows = Array.from({ length: FONT_METRICS.glyphHeight }, (_, row) =>
    centred(drawn[row] ?? '', width),
  );
  if (above.length) {
    const top = DOTTED.includes(base) ? ROOM_ABOVE : rows.findIndex((row) => !isBlank(row));
    const body = rows.slice(top, FONT_METRICS.ascent);
    const lower = lowered(body, FONT_METRICS.ascent - ROOM_ABOVE);
    const start = FONT_METRICS.ascent - lower.length;
    rows.splice(0, FONT_METRICS.ascent, ...Array<string>(start).fill(blank), ...lower);
    above.slice(0, start).forEach((row, i) => (rows[i] = centred(row, width)));
  }
  below.forEach((row, i) => (rows[FONT_METRICS.ascent + i] = centred(row, width)));
  return rows;
}
