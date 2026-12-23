import { accentedRows } from './accents';
import { FONT_METRICS } from './constants';
import { fitEmoji, fitLetter, fitSquare, fitWord, inCell } from './fitted-text';
import { DrawTextOptions, Glyph, PlacedPiece, TextLayout, TextPiece } from './models';
import { Bitmap } from './raster';
import {
  breakParts,
  cellOf,
  graphemes,
  isArabic,
  joinedReference,
  lineDirection,
  textPieces,
  visualOrder,
} from './scripts';
import { TextMask } from './text-mask';
import { onTextPainterChange, paintText } from './text-painter';
import { Ink, PieceKind, TextDirection } from './types';

/**
 * Relief Sans: the brand's one typeface.
 *
 * A bold bitmap face drawn on a 10-row grid: 8 rows from cap height to the
 * baseline and 2 rows of descender. Vertical stems are 2 pixels wide and
 * horizontals 1 pixel, which keeps it solid at small sizes and gives the
 * tiles enough mass to cast a shadow when it is enlarged.
 *
 * Each glyph lists its rows from the cap line down. `#` is lit. Letters with
 * accents are put together from the letter and its marks.
 *
 * Characters it lacks (Greek, Cyrillic, Chinese, Arabic, emoji…) come from an
 * ordinary font, fitted to the same grid: see `fitted-text.ts`. Letters get
 * the ten rows and the wide stems of Relief Sans. Scripts that need more get
 * twelve, one row more above and below, which leaves one of the thirteen rows
 * of a line empty. A host without a canvas brings its own `setTextPainter`.
 */
const GLYPHS: Record<string, readonly string[]> = {
  A: ['.####.', '##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
  B: ['#####.', '##..##', '##..##', '#####.', '##..##', '##..##', '##..##', '#####.'],
  C: ['.####.', '##..##', '##....', '##....', '##....', '##....', '##..##', '.####.'],
  D: ['#####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '#####.'],
  E: ['#####', '##...', '##...', '####.', '##...', '##...', '##...', '#####'],
  F: ['#####', '##...', '##...', '####.', '##...', '##...', '##...', '##...'],
  G: ['.####.', '##..##', '##....', '##....', '##.###', '##..##', '##..##', '.#####'],
  H: ['##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##', '##..##'],
  I: ['##', '##', '##', '##', '##', '##', '##', '##'],
  J: ['....##', '....##', '....##', '....##', '....##', '##..##', '##..##', '.####.'],
  K: ['##..##', '##.##.', '####..', '###...', '####..', '##.##.', '##..##', '##..##'],
  L: ['##...', '##...', '##...', '##...', '##...', '##...', '##...', '#####'],
  M: [
    '##....##',
    '###..###',
    '########',
    '##.##.##',
    '##....##',
    '##....##',
    '##....##',
    '##....##',
  ],
  N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##', '##...##'],
  O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  P: ['#####.', '##..##', '##..##', '##..##', '#####.', '##....', '##....', '##....'],
  Q: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##.###', '.####.', '....##'],
  R: ['#####.', '##..##', '##..##', '##..##', '#####.', '##.##.', '##..##', '##..##'],
  S: ['.####.', '##..##', '##....', '.####.', '....##', '....##', '##..##', '.####.'],
  T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
  U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  V: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
  W: [
    '##....##',
    '##....##',
    '##....##',
    '##.##.##',
    '##.##.##',
    '########',
    '###..###',
    '##....##',
  ],
  X: ['##..##', '##..##', '.####.', '..##..', '..##..', '.####.', '##..##', '##..##'],
  Y: ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..', '..##..'],
  Z: ['######', '....##', '...##.', '..##..', '.##...', '##....', '##....', '######'],

  a: ['......', '......', '.####.', '....##', '.#####', '##..##', '##..##', '.#####'],
  b: ['##....', '##....', '#####.', '##..##', '##..##', '##..##', '##..##', '#####.'],
  c: ['.....', '.....', '.####', '##...', '##...', '##...', '##...', '.####'],
  d: ['....##', '....##', '.#####', '##..##', '##..##', '##..##', '##..##', '.#####'],
  e: ['......', '......', '.####.', '##..##', '######', '##....', '##....', '.####.'],
  f: ['..###', '.##..', '####.', '.##..', '.##..', '.##..', '.##..', '.##..'],
  g: [
    '......',
    '......',
    '.#####',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '.#####',
    '....##',
    '.####.',
  ],
  h: ['##....', '##....', '#####.', '##..##', '##..##', '##..##', '##..##', '##..##'],
  i: ['##', '..', '##', '##', '##', '##', '##', '##'],
  j: ['..##', '....', '..##', '..##', '..##', '..##', '..##', '..##', '..##', '###.'],
  k: ['##....', '##....', '##..##', '##.##.', '####..', '####..', '##.##.', '##..##'],
  l: ['##', '##', '##', '##', '##', '##', '##', '##'],
  m: [
    '........',
    '........',
    '#######.',
    '##.##.##',
    '##.##.##',
    '##.##.##',
    '##.##.##',
    '##.##.##',
  ],
  n: ['......', '......', '#####.', '##..##', '##..##', '##..##', '##..##', '##..##'],
  o: ['......', '......', '.####.', '##..##', '##..##', '##..##', '##..##', '.####.'],
  p: [
    '......',
    '......',
    '#####.',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '#####.',
    '##....',
    '##....',
  ],
  q: [
    '......',
    '......',
    '.#####',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '.#####',
    '....##',
    '....##',
  ],
  r: ['.....', '.....', '##.##', '####.', '##...', '##...', '##...', '##...'],
  s: ['......', '......', '.####.', '##....', '.####.', '....##', '....##', '#####.'],
  t: ['.##..', '.##..', '#####', '.##..', '.##..', '.##..', '.##..', '..###'],
  u: ['......', '......', '##..##', '##..##', '##..##', '##..##', '##..##', '.#####'],
  v: ['......', '......', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
  w: [
    '........',
    '........',
    '##....##',
    '##....##',
    '##.##.##',
    '##.##.##',
    '########',
    '.##..##.',
  ],
  x: ['......', '......', '##..##', '.####.', '..##..', '..##..', '.####.', '##..##'],
  y: [
    '......',
    '......',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '.#####',
    '....##',
    '.####.',
  ],
  z: ['......', '......', '######', '...##.', '..##..', '.##...', '##....', '######'],

  Æ: [
    '.#######',
    '##.##...',
    '##.##...',
    '##.####.',
    '#####...',
    '##.##...',
    '##.##...',
    '##.#####',
  ],
  Ø: ['.####.', '##..##', '##.###', '##.###', '###.##', '###.##', '##..##', '.####.'],
  Œ: [
    '.#######',
    '##.##...',
    '##.##...',
    '##.####.',
    '##.##...',
    '##.##...',
    '##.##...',
    '.#######',
  ],
  Ð: ['.#####.', '.##..##', '.##..##', '####.##', '.##..##', '.##..##', '.##..##', '.#####.'],
  Đ: ['.#####.', '.##..##', '.##..##', '####.##', '.##..##', '.##..##', '.##..##', '.#####.'],
  Þ: ['##....', '#####.', '##..##', '##..##', '##..##', '#####.', '##....', '##....'],
  Ł: ['.##...', '.##...', '.##.#.', '.####.', '###...', '.##...', '.##...', '.#####'],
  æ: [
    '........',
    '........',
    '.######.',
    '...##.##',
    '.#######',
    '##.##...',
    '##.##...',
    '.######.',
  ],
  ø: ['......', '......', '.####.', '##.###', '##.###', '###.##', '###.##', '.####.'],
  œ: [
    '........',
    '........',
    '.######.',
    '##.##.##',
    '##.#####',
    '##.##...',
    '##.##...',
    '.######.',
  ],
  ß: ['.###..', '##.##.', '##.##.', '##.##.', '##..##', '##..##', '##..##', '##.##.'],
  ð: ['.##.#.', '..###.', '.#..##', '.#####', '##..##', '##..##', '##..##', '.####.'],
  þ: [
    '##....',
    '##....',
    '#####.',
    '##..##',
    '##..##',
    '##..##',
    '##..##',
    '#####.',
    '##....',
    '##....',
  ],
  ł: ['.##.', '.##.', '.###', '.##.', '###.', '.##.', '.##.', '.##.'],
  đ: ['...##.', '.#####', '...##.', '.####.', '##.##.', '##.##.', '##.##.', '.####.'],
  ı: ['..', '..', '##', '##', '##', '##', '##', '##'],

  '0': ['.####.', '##..##', '##..##', '##.###', '###.##', '##..##', '##..##', '.####.'],
  '1': ['.##.', '###.', '.##.', '.##.', '.##.', '.##.', '.##.', '####'],
  '2': ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'],
  '3': ['.####.', '##..##', '....##', '..###.', '....##', '....##', '##..##', '.####.'],
  '4': ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'],
  '5': ['######', '##....', '#####.', '....##', '....##', '....##', '##..##', '.####.'],
  '6': ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
  '7': ['######', '....##', '...##.', '...##.', '..##..', '..##..', '..##..', '..##..'],
  '8': ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '##..##', '.####.'],
  '9': ['.####.', '##..##', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],

  ' ': ['...'],
  '.': ['..', '..', '..', '..', '..', '..', '##', '##'],
  ',': ['..', '..', '..', '..', '..', '..', '##', '##', '.#', '#.'],
  ':': ['..', '..', '##', '##', '..', '..', '##', '##'],
  ';': ['..', '..', '##', '##', '..', '..', '##', '##', '.#', '#.'],
  '!': ['##', '##', '##', '##', '##', '..', '##', '##'],
  '?': ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..', '..##..'],
  "'": ['##', '##', '#.'],
  '’': ['##', '##', '.#'],
  '"': ['##.##', '##.##', '#..#.'],
  '‘': ['.#', '##', '##'],
  '“': ['.#.#', '####', '####'],
  '”': ['####', '####', '#.#.'],
  '„': ['....', '....', '....', '....', '....', '....', '####', '####', '#.#.'],
  '«': ['......', '......', '.##.##', '##.##.', '##.##.', '.##.##'],
  '»': ['......', '......', '##.##.', '.##.##', '.##.##', '##.##.'],
  '¡': ['..', '..', '##', '##', '..', '##', '##', '##', '##', '##'],
  '¿': [
    '......',
    '......',
    '..##..',
    '..##..',
    '......',
    '..##..',
    '.##...',
    '##....',
    '##..##',
    '.####.',
  ],
  $: ['..##..', '.#####', '##.#..', '.####.', '..#.##', '..#.##', '#####.', '..##..'],
  '€': ['..####', '.##..#', '#####.', '.##...', '#####.', '.##...', '.##..#', '..####'],
  '£': ['..###.', '.##.##', '.##...', '#####.', '.##...', '.##...', '.##...', '######'],
  '§': ['.####.', '##....', '.####.', '##..##', '##..##', '.####.', '....##', '.####.'],
  '\\': ['##...', '##...', '.##..', '.##..', '..##.', '..##.', '...##', '...##'],
  '|': ['##', '##', '##', '##', '##', '##', '##', '##', '##', '##'],
  '~': ['.......', '.......', '.......', '.###.##', '##.###.'],
  '^': ['..##..', '.####.', '##..##'],
  '`': ['##.', '.##'],
  '{': ['..##', '.##.', '.##.', '##..', '.##.', '.##.', '.##.', '..##'],
  '}': ['##..', '.##.', '.##.', '..##', '.##.', '.##.', '.##.', '##..'],
  '-': ['....', '....', '....', '....', '####'],
  '–': ['.....', '.....', '.....', '.....', '#####'],
  '—': ['........', '........', '........', '........', '########'],
  _: ['......', '......', '......', '......', '......', '......', '......', '......', '######'],
  '(': ['.##', '##.', '##.', '##.', '##.', '##.', '##.', '.##'],
  ')': ['##.', '.##', '.##', '.##', '.##', '.##', '.##', '##.'],
  '[': ['###', '##.', '##.', '##.', '##.', '##.', '##.', '###'],
  ']': ['###', '.##', '.##', '.##', '.##', '.##', '.##', '###'],
  '/': ['...##', '...##', '..##.', '..##.', '.##..', '.##..', '##...', '##...'],
  '+': ['......', '......', '..##..', '..##..', '######', '..##..', '..##..'],
  '=': ['.....', '.....', '.....', '#####', '.....', '#####'],
  '<': ['....', '....', '..##', '.##.', '##..', '.##.', '..##'],
  '>': ['....', '....', '##..', '.##.', '..##', '.##.', '##..'],
  '%': ['##...##', '##..##.', '...##..', '..##...', '.##....', '##..##.', '#...##.'],
  '&': ['.###..', '##.##.', '##.##.', '.###..', '###.##', '##.##.', '##.##.', '.##.##'],
  '#': ['.##.##.', '.##.##.', '#######', '.##.##.', '.##.##.', '#######', '.##.##.', '.##.##.'],
  '*': ['......', '#.##.#', '.####.', '######', '.####.', '#.##.#'],
  '@': ['.#####.', '##...##', '##.####', '##.##.#', '##.####', '##.....', '##...##', '.#####.'],
  '•': ['....', '....', '.##.', '####', '####', '.##.'],
  '·': ['..', '..', '..', '##', '##'],
  '≠': ['......', '....##', '######', '..##..', '######', '##....'],
  '،': ['..', '..', '..', '..', '.#', '#.', '##', '##'],
  '؛': ['..', '.#', '#.', '##', '##', '..', '##', '##'],
  '؟': ['.####.', '##..##', '##....', '.##...', '..##..', '......', '..##..', '..##..'],
  '×': ['......', '......', '##..##', '.####.', '..##..', '.####.', '##..##'],
  '→': ['.......', '.......', '....#..', '....##.', '#######', '....##.', '....#..'],
  '←': ['.......', '.......', '..#....', '.##....', '#######', '.##....', '..#....'],
  '↑': ['..##..', '.####.', '######', '..##..', '..##..', '..##..', '..##..', '..##..'],
  '↓': ['..##..', '..##..', '..##..', '..##..', '..##..', '######', '.####.', '..##..'],
  '°': ['.##.', '#..#', '#..#', '.##.'],
  '⌘': ['.......', '.#...#.', '#.#.#.#', '.#####.', '..#.#..', '.#####.', '#.#.#.#', '.#...#.'],
  '⇧': ['...#...', '..#.#..', '.#...#.', '##...##', '.#...#.', '.#...#.', '.#...#.', '.#####.'],
  '⌃': ['...##...', '..####..', '.##..##.', '##....##'],
  '⌥': [
    '###..###',
    '..#.....',
    '..##....',
    '...#....',
    '...##...',
    '....#...',
    '....##..',
    '.....###',
  ],
  '…': [
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '##.##.##',
    '##.##.##',
  ],
};

/** Cyrillic and Greek letters that look like a Latin one, each above its twin. */
const TWINS = [
  ['АВЕЅІЈКМНОРСТХаеѕіјорсух', 'ABESIJKMHOPCTXaesijopcyx'],
  ['ΑΒΕΖΗΙΚΜΝΟΡΤΥΧο', 'ABEZHIKMNOPTYXo'],
] as const;
const LATIN_TWINS = new Map(
  TWINS.flatMap(([letters, latin]) => Array.from(letters, (letter, i) => [letter, latin[i]])),
);

/** The character with its letter replaced by the Latin one that looks the same, if there is one. */
function latinTwin(char: string): string {
  const [letter, ...marks] = char.normalize('NFD');
  const twin = LATIN_TWINS.get(letter);
  return twin ? [twin, ...marks].join('').normalize('NFC') : char;
}

const FALLBACK: readonly string[] = [
  '######',
  '#....#',
  '#....#',
  '#....#',
  '#....#',
  '#....#',
  '#....#',
  '######',
];

const ELLIPSIS = '…';
const NOTHING: Glyph = {
  width: 0,
  bitmap: new Bitmap(0, FONT_METRICS.glyphHeight),
  rise: 0,
};
/** The space of Chinese and Japanese, as wide as a character. */
const WIDE_SPACE = '\u3000';
const WIDE_SPACE_ROWS = ['.'.repeat(FONT_METRICS.glyphHeight + 1)];

/** Texts and glyphs kept ready to draw. A screen has far fewer. */
const CACHE_LIMIT = 2000;
const PAINTED_LETTER = 96;
const PAINTED_SQUARE = 96;
const PAINTED_WORD = 64;
const REGULAR = 400;
const BOLD = 700;
/** How words of joined letters are fitted: Arabic needs heavier strokes than the rest. */
const ARABIC_FIT = { weight: BOLD, cover: 0.45, stretch: 1.1 };
const WORD_FIT = { weight: REGULAR, cover: 0.4, stretch: 1.15 };

const own = new Map<string, Glyph | null>();
const fitted = new Map<string, Glyph>();
const layouts = new Map<string, TextLayout>();
const references = new Map<string, TextMask | null>();

onTextPainterChange(() => [fitted, layouts, references].forEach((cache) => cache.clear()));

function cached<T>(cache: Map<string, T>, key: string, make: () => T): T {
  const known = cache.get(key);
  if (known !== undefined) return known;
  if (cache.size >= CACHE_LIMIT) cache.clear();
  const made = make();
  cache.set(key, made);
  return made;
}

function glyphFromRows(rows: readonly string[]): Glyph {
  const bitmap = Bitmap.fromRows(rows);
  const padded = new Bitmap(bitmap.width, FONT_METRICS.glyphHeight).blit(bitmap, 0, 0);
  return { width: bitmap.width, bitmap: padded, rise: 0 };
}

/** A character of Relief Sans; null when the face does not have it. */
const ownGlyph = (char: string): Glyph | null =>
  cached(own, char, () => {
    const drawn = latinTwin(char);
    const rows = GLYPHS[drawn] ?? accentedRows(drawn, (base) => GLYPHS[base]);
    return rows ? glyphFromRows(rows) : null;
  });

const isOwn = (char: string): boolean => ownGlyph(char) !== null;

function painted(text: string, size: number, weight: number): TextMask | null {
  const paint = paintText(text, { size, weight });
  return paint && new TextMask(paint);
}

/** A character that shows how large the others of its script are painted. */
const reference = (text: string, size: number, weight: number): TextMask | null =>
  cached(references, text, () => painted(text, size, weight));

const heightAbove = ({ baseline, ink }: TextMask): number => (ink ? baseline - ink.top : 0);

/** Draws a piece with an ordinary font, fitted to the tiles; null when nothing can paint it. */
function fit(text: string, kind: PieceKind): Glyph | null {
  switch (kind) {
    case 'square': {
      const mask = painted(text, PAINTED_SQUARE, REGULAR);
      const box = reference('国', PAINTED_SQUARE, REGULAR);
      const drawn = mask && box && fitSquare(mask, box);
      const { width, align } = cellOf(text);
      return drawn && inCell(drawn, width, align);
    }
    case 'emoji': {
      const mask = painted(text, PAINTED_SQUARE, REGULAR);
      return mask && fitEmoji(mask);
    }
    case 'word': {
      const fitting = isArabic(text) ? ARABIC_FIT : WORD_FIT;
      const { letter, rows } = joinedReference(text);
      const mask = painted(text, PAINTED_WORD, fitting.weight);
      const height = reference(letter, PAINTED_WORD, fitting.weight);
      return mask && height && fitWord(mask, heightAbove(height) / rows, fitting);
    }
    default: {
      const mask = painted(text, PAINTED_LETTER, REGULAR);
      const capital = reference('H', PAINTED_LETTER, REGULAR);
      return mask && capital && fitLetter(mask, heightAbove(capital));
    }
  }
}

/** A box for each character of a piece that nothing can draw. */
function boxes(text: string): Glyph {
  const count = graphemes(text).length;
  return glyphFromRows(FALLBACK.map((row) => Array(count).fill(row).join('.')));
}

const pieceGlyph = (text: string, kind: PieceKind): Glyph =>
  ownGlyph(text) ??
  cached(fitted, text, () => {
    if (!text.trim()) return glyphFromRows(text === WIDE_SPACE ? WIDE_SPACE_ROWS : GLYPHS[' ']);
    return fit(text, kind) ?? boxes(text);
  });

const piecesOf = (text: string): TextPiece[] => textPieces(text, isOwn);

/**
 * The drawing of one character, with its marks. A character Relief Sans does
 * not have comes from an ordinary font, fitted to the same rows, and is a box
 * where there is no font to paint it with.
 */
export function glyph(char: string): Glyph {
  const own = ownGlyph(char);
  if (own) return own;
  const [piece] = piecesOf(char);
  return piece ? pieceGlyph(piece.text, piece.kind) : NOTHING;
}

const layoutOf = (text: string): TextLayout =>
  cached(layouts, text, () => {
    const pieces: PlacedPiece[] = [];
    let x = 0;
    for (const piece of visualOrder(piecesOf(text))) {
      const drawn = pieceGlyph(piece.text, piece.kind);
      pieces.push({ ...piece, x, glyph: drawn });
      x += drawn.width + FONT_METRICS.tracking;
    }
    const rise = pieces.reduce((max, { glyph: { rise } }) => Math.max(max, rise), 0);
    return { pieces, width: Math.max(0, x - FONT_METRICS.tracking), rise };
  });

/** Width of a run of text in pixels, without trailing tracking. */
export function measureText(text: string): number {
  return layoutOf(text).width;
}

/**
 * Rows a text reaches above the cap line, and as many below the descenders: 1
 * with a script that needs twelve rows, such as Chinese or Arabic, otherwise 0.
 */
export function textRise(text: string): number {
  return layoutOf(text).rise;
}

/** The direction a line of text runs in: that of its first letter. */
export function textDirection(text: string): TextDirection {
  return lineDirection(piecesOf(text));
}

/**
 * Where a caret stands before the character at `index`, in pixels from the
 * left of the text. In a script that runs from right to left that is on the
 * right of the character.
 */
export function caretOffset(text: string, index: number): number {
  const { pieces, width } = layoutOf(text);
  const { tracking } = FONT_METRICS;
  const next = pieces.find(({ start, end }) => index >= start && index < end);
  if (next) {
    // Letters that join are one piece: the caret goes a share of the way in.
    const share = (index - next.start) / (next.end - next.start);
    const into = Math.round(share * next.glyph.width);
    if (next.direction === 'ltr') return next.x + into;
    return next.x + next.glyph.width + tracking - into;
  }
  if (!pieces.length || index <= 0) return 0;
  return textDirection(text) === 'rtl' ? 0 : width + tracking;
}

/**
 * Draws text with its cap line at `y`. Returns the x position after the last glyph.
 */
export function drawText(
  bitmap: Bitmap,
  text: string,
  x: number,
  y: number,
  options: DrawTextOptions = {},
): number {
  const ink = options.ink ?? 1;
  const clipLeft = options.clipLeft ?? -Infinity;
  const clipRight = options.clipRight ?? Infinity;
  const { pieces, width, rise } = layoutOf(text);
  for (const { x: offset, glyph: g } of pieces) {
    for (let gy = 0; gy < g.bitmap.height; gy++) {
      for (let gx = 0; gx < g.width; gx++) {
        const px = x + offset + gx;
        if (px < clipLeft || px >= clipRight) continue;
        if (g.bitmap.data[gy * g.bitmap.width + gx]) bitmap.set(px, y - g.rise + gy, ink);
      }
    }
  }
  const end = pieces.length ? x + width : x - FONT_METRICS.tracking;
  if (options.underline) {
    for (let px = x; px < end; px++) {
      if (px >= clipLeft && px < clipRight) bitmap.set(px, y + underlineRow(rise), ink);
    }
  }
  return end;
}

/** The row of an underline, from the cap line: under the letters, or under all of a taller script. */
const underlineRow = (rise: number): number =>
  rise ? FONT_METRICS.glyphHeight + rise : FONT_METRICS.ascent + 1;

/**
 * Renders text on its own bitmap, sized to fit. Its cap line is `textRise`
 * rows down.
 */
export function textBitmap(text: string): Bitmap {
  const rise = textRise(text);
  const height = FONT_METRICS.glyphHeight + 2 * rise;
  const bitmap = new Bitmap(Math.max(1, measureText(text)), height);
  drawText(bitmap, text, 0, rise);
  return bitmap;
}

/** The parts of a word between which a line can end: the whole word in a script with spaces. */
export const breakableParts = (word: string): string[] => breakParts(word, isOwn);

/** The largest count up to `most` that still fits, where every smaller one does too. */
function largestFitting(most: number, fits: (count: number) => boolean): number {
  let [fitting, tooMany] = [0, most + 1];
  while (tooMany - fitting > 1) {
    const middle = Math.floor((fitting + tooMany) / 2);
    if (fits(middle)) fitting = middle;
    else tooMany = middle;
  }
  return fitting;
}

/**
 * Text no wider than `maxWidth` pixels: as it is when it fits, otherwise cut
 * after the last whole letter that leaves room for "…". Empty when not even
 * the ellipsis fits.
 */
export function truncateText(text: string, maxWidth: number): string {
  if (measureText(text) <= maxWidth) return text;
  if (measureText(ELLIPSIS) > maxWidth) return '';
  const chars = graphemes(text);
  const start = (count: number) => chars.slice(0, count).join('');
  const kept = largestFitting(
    chars.length,
    (count) => measureText(start(count) + ELLIPSIS) <= maxWidth,
  );
  return start(kept).trimEnd() + ELLIPSIS;
}

/**
 * Breaks text into lines no wider than `maxWidth` pixels, at spaces where
 * possible, and between characters or words in scripts written without spaces.
 */
export function wrapText(text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    const append = (part: string, space: string) => {
      const candidate = line ? line + space + part : part;
      if (measureText(candidate) <= maxWidth || !line) {
        line = candidate;
      } else {
        out.push(line);
        line = part;
      }
      // Hard-break a single word that is wider than the line.
      while (measureText(line) > maxWidth) {
        const chars = graphemes(line);
        if (chars.length < 2) break;
        const start = (count: number) => chars.slice(0, count).join('');
        const cut = largestFitting(chars.length - 1, (n) => measureText(start(n)) <= maxWidth);
        const head = start(Math.max(1, cut));
        out.push(head);
        line = line.slice(head.length);
      }
    };
    for (const word of paragraph.split(/ +/)) {
      breakableParts(word).forEach((part, i) => append(part, i ? '' : ' '));
    }
    out.push(line);
  }
  return out;
}

/** Every character the face draws, for specimens. */
export const CHARACTER_SET = Object.keys(GLYPHS).join('');

/**
 * Relief Micro: 3 × 5 digits for badges and other counters too small for
 * Relief Sans.
 */
const MICRO: Record<string, readonly string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '+': ['...', '.#.', '###', '.#.', '...'],
};

const MICRO_WIDTH = 3;
const MICRO_ADVANCE = MICRO_WIDTH + 1;

export function measureMicro(text: string): number {
  return text.length ? text.length * MICRO_ADVANCE - 1 : 0;
}

export function drawMicro(bitmap: Bitmap, text: string, x: number, y: number, ink: Ink = 1): void {
  [...text].forEach((c, i) => {
    const left = x + i * MICRO_ADVANCE;
    MICRO[c]?.forEach((row, ry) => {
      for (let rx = 0; rx < MICRO_WIDTH; rx++) {
        if (row[rx] === '#') bitmap.set(left + rx, y + ry, ink);
      }
    });
  });
}
