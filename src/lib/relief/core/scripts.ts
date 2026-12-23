import { TextPiece } from './models';
import { CellAlign, PieceKind, TextDirection } from './types';

const RIGHT_TO_LEFT =
  /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
const LETTER = /\p{L}/u;
const DIGIT = /\p{Nd}/u;
const SQUARE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\u3000-\u303f\u30fb\u30fc\uff00-\uffef]/u;
const EMOJI = /^(?:\p{Emoji_Presentation}|\p{Regional_Indicator})|\ufe0f|\u20e3/u;
/** Takes no room of its own: joiners, marks of direction, and half of a pair that was cut. */
const INVISIBLE = /^(?:(?!\n)[\p{Cf}\p{Cc}\p{Cs}\p{Variation_Selector}])+$/u;
/** Written without spaces, so a line can end after any character. */
const BREAKS_ANYWHERE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Bopomofo}\u3000-\u303f\u30fb\u30fc\uff00-\uff65]/u;
const NEVER_FIRST =
  /^[、。，．・：；？！）」』】〕〉》ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ,.:;?!)\]}%”’»…]/u;
const NEVER_LAST = /^[（「『【〔〈《([{“‘«]/u;
/** Written without spaces too, but a line ends between words. */
const UNSPACED_WORDS = /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const HANGUL = /\p{Script=Hangul}/u;
const HALF_WIDTH = /[\uff61-\uffdc\uffe8-\uffee]/u;
const CLOSING_MARK = /^[、。，．）」』】〕〉》：；！？]/u;
const OPENING_MARK = /^[（「『【〔〈《]/u;
/** Columns of a cell. With the tile between characters, a full one is as wide as a line is high. */
const CELL = { square: 12, hangul: 11, mark: 6 };
const NUMBER_SEPARATOR = /^[.,:/]$/;
const NUMBER_SIGN = /^[%$€£°+-]$/;

/**
 * Scripts whose letters join or stack, so that a word is drawn as one piece:
 * a letter that shows their height, and how many rows it gets.
 */
const JOINED: readonly (readonly [RegExp, string, number])[] = [
  [/[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}]/u, 'ا', 8.5],
  [/\p{Script=Thai}/u, 'ก', 7],
  [/\p{Script=Lao}/u, 'ກ', 7],
  [/\p{Script=Khmer}/u, 'ក', 6],
  [/\p{Script=Myanmar}/u, 'က', 6],
  [/\p{Script=Devanagari}/u, 'क', 7],
  [/\p{Script=Bengali}/u, 'ক', 7],
  [/\p{Script=Gujarati}/u, 'ક', 7],
  [/\p{Script=Gurmukhi}/u, 'ਕ', 7],
  [/\p{Script=Tamil}/u, 'க', 7],
  [/\p{Script=Telugu}/u, 'క', 7],
  [/\p{Script=Kannada}/u, 'ಕ', 7],
  [/\p{Script=Malayalam}/u, 'ക', 7],
  [/\p{Script=Sinhala}/u, 'ක', 7],
];

const MIRRORED = new Map('()[]{}<>«»'.split('').map((char, i, all) => [char, all[i ^ 1]]));

const hasSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl;
const segmenter = hasSegmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const wordSegmenter = hasSegmenter ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;

/** What a reader sees as separate characters: a letter with its marks, an emoji with its parts. */
export function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), ({ segment }) => segment);
  return (
    text.match(
      /\p{Regional_Indicator}{2}|\P{M}(?:[\p{M}\u200c\p{Emoji_Modifier}]|\u200d\P{M})*|\p{M}+/gu,
    ) ?? []
  );
}

/** Where words begin in the scripts that have no spaces between them. */
function unspacedWordStarts(text: string): ReadonlySet<number> {
  if (!wordSegmenter || !UNSPACED_WORDS.test(text)) return new Set();
  return new Set(Array.from(wordSegmenter.segment(text), ({ index }) => index));
}

const joinedScript = (text: string): number => JOINED.findIndex(([script]) => script.test(text));

/** The letter that shows how tall the script of a word is, and the rows that letter gets. */
export function joinedReference(text: string): { readonly letter: string; readonly rows: number } {
  const [, letter, rows] = JOINED[Math.max(0, joinedScript(text))];
  return { letter, rows };
}

export const isArabic = (text: string): boolean => joinedScript(text) === 0;

/** The room a character of a square script takes: half a cell for a mark, none of its own for a half-width one. */
export function cellOf(char: string): { readonly width: number; readonly align: CellAlign } {
  if (HALF_WIDTH.test(char)) return { width: 0, align: 'left' };
  if (CLOSING_MARK.test(char)) return { width: CELL.mark, align: 'left' };
  if (OPENING_MARK.test(char)) return { width: CELL.mark, align: 'right' };
  return { width: HANGUL.test(char) ? CELL.hangul : CELL.square, align: 'center' };
}

function kindOf(grapheme: string): PieceKind {
  if (EMOJI.test(grapheme)) return 'emoji';
  if (SQUARE.test(grapheme)) return 'square';
  return joinedScript(grapheme) >= 0 ? 'word' : 'letter';
}

type Strength = TextDirection | 'digit' | 'neutral';

function strengthOf(text: string): Strength {
  if (LETTER.test(text)) return RIGHT_TO_LEFT.test(text) ? 'rtl' : 'ltr';
  return DIGIT.test(text) ? 'digit' : 'neutral';
}

/** The strength of each piece; what stands in or at a number, such as a point, belongs to it. */
function strengthsOf(pieces: readonly TextPiece[]): Strength[] {
  const own = pieces.map(({ text }) => strengthOf(text));
  return own.map((strength, i) => {
    const { text } = pieces[i];
    const [before, after] = [own[i - 1] === 'digit', own[i + 1] === 'digit'];
    const isInNumber = NUMBER_SEPARATOR.test(text) && before && after;
    return isInNumber || (NUMBER_SIGN.test(text) && (before || after)) ? 'digit' : strength;
  });
}

/**
 * Text cut into the pieces it is drawn from, each a character or, where the
 * letters join, a word. In the order they are written, not yet drawn.
 */
export function textPieces(text: string, isOwn: (char: string) => boolean): TextPiece[] {
  const pieces: TextPiece[] = [];
  const wordStarts = unspacedWordStarts(text);
  let at = 0;
  for (const raw of graphemes(text)) {
    const start = at;
    at += raw.length;
    if (INVISIBLE.test(raw)) continue;
    const char = raw.normalize('NFC');
    const kind = isOwn(char) ? 'own' : kindOf(char);
    const last = pieces.at(-1);
    const isSameWord =
      kind === 'word' &&
      last?.kind === 'word' &&
      joinedScript(last.text) === joinedScript(char) &&
      !wordStarts.has(start);
    if (isSameWord) {
      pieces[pieces.length - 1] = { ...last, text: last.text + raw, end: at };
    } else {
      pieces.push({ text: kind === 'word' ? raw : char, kind, start, end: at, direction: 'ltr' });
    }
  }
  return pieces;
}

/** The direction a line of text runs in: that of its first letter. */
export function lineDirection(pieces: readonly TextPiece[]): TextDirection {
  const first = pieces.map(({ text }) => strengthOf(text)).find((s) => s === 'ltr' || s === 'rtl');
  return first === 'rtl' ? 'rtl' : 'ltr';
}

/** The nearest direction that is already settled on one side of a piece. */
function settledBeside(
  settled: readonly (TextDirection | null)[],
  from: number,
  step: 1 | -1,
): TextDirection | null {
  for (let i = from + step; i >= 0 && i < settled.length; i += step) {
    if (settled[i]) return settled[i];
  }
  return null;
}

/**
 * The direction of each piece. A number goes along with the letters before
 * it, and a space or a mark with what stands on both sides of it, or else
 * with the line.
 */
function directionsOf(strengths: readonly Strength[], base: TextDirection): TextDirection[] {
  const letters = strengths.map((s) => (s === 'ltr' || s === 'rtl' ? s : null));
  const settled = strengths.map((s, i) =>
    s === 'digit' ? (settledBeside(letters, i, -1) ?? base) : letters[i],
  );
  return settled.map((direction, i) => {
    if (direction) return direction;
    const before = settledBeside(settled, i, -1) ?? base;
    return before === (settledBeside(settled, i, 1) ?? base) ? before : base;
  });
}

/** The pieces from left to right as they are drawn, each with the direction it runs in. */
export function visualOrder(pieces: readonly TextPiece[]): TextPiece[] {
  const strengths = strengthsOf(pieces);
  if (!strengths.includes('rtl')) return [...pieces];
  const base = lineDirection(pieces);
  const directions = directionsOf(strengths, base);

  const runs: { direction: TextDirection; groups: TextPiece[][] }[] = [];
  pieces.forEach((piece, i) => {
    const direction = directions[i];
    const isDigit = strengths[i] === 'digit';
    const isRtl = direction === 'rtl' && !isDigit;
    const placed: TextPiece = {
      ...piece,
      text: isRtl ? (MIRRORED.get(piece.text) ?? piece.text) : piece.text,
      direction: isRtl ? 'rtl' : 'ltr',
    };
    const run = runs.at(-1);
    if (run?.direction !== direction) runs.push({ direction, groups: [[placed]] });
    else if (isDigit && strengths[i - 1] === 'digit') run.groups.at(-1)?.push(placed);
    else run.groups.push([placed]);
  });
  const ordered = base === 'rtl' ? runs.reverse() : runs;
  return ordered.flatMap(({ direction, groups }) =>
    (direction === 'rtl' ? groups.reverse() : groups).flat(),
  );
}

/** The parts of a word between which a line can end: one part for most scripts. */
export function breakParts(word: string, isOwn: (char: string) => boolean): string[] {
  const pieces = textPieces(word, isOwn);
  const starts = pieces
    .slice(1)
    .filter((piece, i) => {
      const before = pieces[i];
      if (NEVER_FIRST.test(piece.text) || NEVER_LAST.test(before.text)) return false;
      const areWords = piece.kind === 'word' && before.kind === 'word';
      return areWords || BREAKS_ANYWHERE.test(piece.text) || BREAKS_ANYWHERE.test(before.text);
    })
    .map(({ start }) => start);
  return [0, ...starts].map((start, i) => word.slice(start, starts[i]));
}
