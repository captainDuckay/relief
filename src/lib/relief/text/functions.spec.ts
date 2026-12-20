import { FONT_METRICS, QUIET_INK } from '../core/constants';
import { measureText } from '../core/font';
import { drawTextBlock, wrapWidth } from './functions';
import { TextBlock } from './models';

const block = (overrides: Partial<TextBlock> = {}): TextBlock => ({
  text: 'Relief',
  wrapWidth: 0,
  align: 'start',
  inverse: false,
  underline: false,
  secondary: false,
  magnify: 1,
  visibleChars: -1,
  caret: false,
  padding: 0,
  ...overrides,
});

describe('wrapWidth', () => {
  it('fills the space given, capped by maxWidth', () => {
    expect(wrapWidth(0, false, 300, 1)).toBe(0);
    expect(wrapWidth(80, false, 300, 1)).toBe(80);
    expect(wrapWidth(0, true, 300, 1)).toBe(300);
    expect(wrapWidth(80, true, 300, 1)).toBe(80);
    expect(wrapWidth(0, true, 300, 2)).toBe(150);
  });
});

describe('drawTextBlock', () => {
  it('sizes the bitmap to the text', () => {
    const b = drawTextBlock(block());
    expect(b.width).toBe(measureText('Relief'));
    expect(b.height).toBe(FONT_METRICS.glyphHeight);
  });

  it('frames inverse text in a solid block', () => {
    const b = drawTextBlock(block({ inverse: true }));
    expect(b.width).toBe(measureText('Relief') + 6);
    expect(b.get(0, 0)).toBe(1);
  });

  it('magnifies the glyphs', () => {
    expect(drawTextBlock(block({ magnify: 2 })).width).toBe(measureText('Relief') * 2);
  });

  it('keeps every pixel of secondary text, in quiet ink', () => {
    const plain = drawTextBlock(block());
    const quiet = drawTextBlock(block({ secondary: true, magnify: 2 }));
    expect(quiet.litCount()).toBe(plain.litCount() * 4);
    expect(quiet.data.every((v) => v === 0 || v === QUIET_INK)).toBe(true);
  });
});
