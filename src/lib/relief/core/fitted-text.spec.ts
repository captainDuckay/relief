import {
  CHARACTER_SET,
  caretOffset,
  drawText,
  glyph,
  measureText,
  textBitmap,
  textDirection,
  textRise,
  truncateText,
  wrapText,
} from './font';
import { FONT_METRICS } from './constants';
import { PaintedText, TextStyle } from './models';
import { Bitmap } from './raster';
import { graphemes } from './scripts';
import { setTextPainter } from './text-painter';

const rowsOf = (bitmap: Bitmap): string[] =>
  Array.from({ length: bitmap.height }, (_, y) =>
    Array.from({ length: bitmap.width }, (_, x) => (bitmap.get(x, y) ? '#' : '.')).join(''),
  );

type Block = readonly [x: number, top: number, w: number, h: number];

/** Paints blocks, in shares of the font size, from the left and up from the baseline. */
function paintBlocks(blocks: readonly Block[], { size }: TextStyle): PaintedText {
  const width = Math.ceil(size * (1 + Math.max(...blocks.map(([x, , w]) => x + w))));
  const height = 3 * size;
  const baseline = 2 * size;
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, top, w, h] of blocks) {
    const left = Math.round((0.5 + x) * size);
    const y0 = Math.round(baseline - top * size);
    for (let y = y0; y < y0 + Math.round(h * size); y++) {
      for (let px = left; px < left + Math.round(w * size); px++)
        data[(y * width + px) * 4 + 3] = 255;
    }
  }
  return { width, height, baseline, data };
}

/** A capital is 0.8 of the size, so a row of a letter is a tenth of it. */
const SHAPES: Readonly<Record<string, readonly Block[]>> = {
  H: [[0, 0.8, 0.6, 0.8]],
  国: [[0, 0.84, 0.96, 0.96]],
  // Two thin stems a tile and a half apart: they grow together unless the letter gets wider.
  Ш: [
    [0, 0.8, 0.05, 0.8],
    [0.2, 0.8, 0.05, 0.8],
    [0.4, 0.8, 0.05, 0.8],
  ],
  ρ: [[0, 0.6, 0.1, 0.8]],
};

const painted: string[] = [];

const blockPainter = (text: string, style: TextStyle): PaintedText => {
  painted.push(text);
  const wide = 0.5 * graphemes(text).length;
  return paintBlocks(SHAPES[text] ?? [[0, 0.8, wide, 0.8]], style);
};

beforeEach(() => {
  painted.length = 0;
  setTextPainter(blockPainter);
});

afterEach(() => setTextPainter(null));

describe('text Relief Sans can draw', () => {
  it('is never painted with another font', () => {
    const drawn = graphemes(CHARACTER_SET).map((char) => rowsOf(glyph(char).bitmap));
    textBitmap(CHARACTER_SET + 'éåñőŻç');
    setTextPainter(null);
    expect(painted).toEqual([]);
    expect(graphemes(CHARACTER_SET).map((char) => rowsOf(glyph(char).bitmap))).toEqual(drawn);
  });

  it('is its letters side by side, one tile apart, in ten rows', () => {
    const line = new Bitmap(measureText(CHARACTER_SET), FONT_METRICS.glyphHeight);
    let x = 0;
    for (const char of CHARACTER_SET) {
      line.blit(glyph(char).bitmap, x, 0);
      x += glyph(char).width + FONT_METRICS.tracking;
    }
    expect(rowsOf(textBitmap(CHARACTER_SET))).toEqual(rowsOf(line));
    expect(textRise(CHARACTER_SET)).toBe(0);
  });

  it('lends its letters to Cyrillic and Greek ones that look the same', () => {
    expect(rowsOf(textBitmap('Ёсо Ο'))).toEqual(rowsOf(textBitmap('Ëco O')));
    expect(painted).toEqual([]);
  });

  it('takes a letter and a separate accent as one letter', () => {
    expect(rowsOf(textBitmap('e\u0301'))).toEqual(rowsOf(glyph('é').bitmap));
  });
});

describe('letters from another font', () => {
  it('stand on the baseline and reach the cap line', () => {
    const rows = rowsOf(glyph('Г').bitmap);
    expect(rows).toHaveLength(FONT_METRICS.glyphHeight);
    expect(rows.slice(0, 8).every((row) => row.includes('#'))).toBe(true);
    expect(rows.slice(8).join('')).not.toContain('#');
  });

  it('reach below the baseline when they have a tail', () => {
    const rows = rowsOf(glyph('ρ').bitmap);
    expect(rows[0]).not.toContain('#');
    expect(rows[9]).toContain('#');
  });

  it('keep their strokes apart, in stems two tiles wide', () => {
    expect(rowsOf(glyph('Ш').bitmap)[0]).toMatch(/^##\.+##\.+##$/);
  });

  it('are painted once', () => {
    textBitmap('ГГГ');
    textBitmap('Г Г');
    expect(painted.filter((text) => text === 'Г')).toHaveLength(1);
  });

  it('are painted again by a new painter', () => {
    const before = rowsOf(glyph('Г').bitmap);
    setTextPainter((_, style) => paintBlocks(SHAPES['Ш'], style));
    expect(rowsOf(glyph('Г').bitmap)).not.toEqual(before);
  });

  it('are boxes, one for each, where nothing can paint', () => {
    const box = rowsOf(glyph('Г').bitmap);
    setTextPainter(null);
    expect(rowsOf(glyph('Г').bitmap)).not.toEqual(box);
    expect(glyph('Г').rise).toBe(0);
    expect(measureText('سلام')).toBe(4 * glyph('س').width + 3);
  });
});

describe('scripts that need twelve rows', () => {
  it('reach one row above the cap line and one below the descenders', () => {
    expect(textRise('国')).toBe(1);
    expect(rowsOf(textBitmap('国'))).toEqual(Array(12).fill('#'.repeat(12)));
  });

  it('leave a row of a line empty', () => {
    const lines = new Bitmap(12, 2 * FONT_METRICS.lineHeight);
    drawText(lines, '国', 0, 1);
    drawText(lines, '国', 0, 1 + FONT_METRICS.lineHeight);
    expect(rowsOf(lines).filter((row) => !row.includes('#'))).toHaveLength(2);
  });

  it('keep Relief Sans beside them on its own rows', () => {
    const rows = rowsOf(textBitmap('A国'));
    expect(rows.slice(1, 9).map((row) => row.slice(0, 6))).toEqual(
      rowsOf(glyph('A').bitmap).slice(0, 8),
    );
  });

  it('count as one character each, whatever they are made of', () => {
    const family = '\u{1f468}\u200d\u{1f469}\u200d\u{1f467}';
    expect(measureText(family)).toBe(glyph(family).width);
    expect(painted).toEqual([family]);
  });
});

describe('text from right to left', () => {
  /** The painted letters, by where they end up on the line. */
  const order = (text: string): number[] => graphemes(text).map((_, i) => caretOffset(text, i));

  it('knows its direction by its first letter', () => {
    expect(textDirection('12 שלום')).toBe('rtl');
    expect(textDirection('Ada, שלום')).toBe('ltr');
    expect(textDirection('12')).toBe('ltr');
  });

  it('starts at the right', () => {
    const [first, second, third] = order('אבג');
    expect(first).toBeGreaterThan(second);
    expect(second).toBeGreaterThan(third);
    expect(caretOffset('אבג', 3)).toBe(0);
  });

  it('keeps numbers and other scripts reading from the left', () => {
    const text = 'א 12.5 Hi';
    const [alef, , one, two, , five, , h, i] = order(text);
    expect(one).toBeLessThan(two);
    expect(two).toBeLessThan(five);
    expect(h).toBeLessThan(i);
    expect(i).toBeLessThan(one);
    expect(five).toBeLessThan(alef);
  });

  it('turns brackets around', () => {
    const width = measureText('(');
    const rows = rowsOf(textBitmap('(א)'));
    expect(rows.map((row) => row.slice(0, width))).toEqual(rowsOf(glyph('(').bitmap));
  });

  it('paints a word of joined letters in one piece', () => {
    textBitmap('سلام عليكم');
    expect(painted).toContain('سلام');
    expect(painted).toContain('عليكم');
    expect(painted).not.toContain('س');
  });
});

describe('breaking and cutting', () => {
  it('breaks between characters of a script without spaces', () => {
    expect(wrapText('国国国国国', 3 * 13)).toEqual(['国国国', '国国']);
  });

  it('never starts a line with a closing mark', () => {
    expect(wrapText('国国国。国', 3 * 13)).toEqual(['国国', '国。国']);
  });

  it('breaks a paragraph in two scripts at its spaces too', () => {
    expect(wrapText('Budget 国国', measureText('Budget 国'))).toEqual(['Budget 国', '国']);
  });

  it('cuts between characters, never inside one', () => {
    const thumb = '\u{1f44d}\u{1f3fd}';
    const cut = truncateText(thumb.repeat(4), measureText(`${thumb}${thumb}…`));
    expect(cut).toBe(`${thumb}${thumb}…`);
    expect(wrapText(thumb.repeat(2), measureText(thumb))).toEqual([thumb, thumb]);
  });
});
