import { PATTERNS } from './constants';
import { clipToShape, fillRoundPattern, patternIn } from './draw';
import { Bitmap } from './raster';

describe('clipToShape', () => {
  it('keeps only the lit pixels inside the shape', () => {
    const source = new Bitmap(4, 4).fillRect(0, 0, 4, 4);
    const shape = new Bitmap(4, 4).fillRect(1, 1, 2, 3);
    const clipped = clipToShape(source, shape);
    expect(clipped.litCount()).toBe(6);
    expect(clipped.get(0, 0)).toBe(0);
    expect(clipped.get(2, 3)).toBe(1);
  });

  it('leaves both of its inputs untouched', () => {
    const source = new Bitmap(2, 2).fillRect(0, 0, 2, 2);
    const shape = new Bitmap(2, 2).fillRect(0, 0, 1, 1);
    clipToShape(source, shape);
    expect(source.litCount()).toBe(4);
    expect(shape.litCount()).toBe(1);
  });
});

describe('patternIn', () => {
  it('fills a shape with a pattern and nothing outside it', () => {
    const shape = new Bitmap(8, 8).fillRect(0, 0, 4, 8);
    const filled = patternIn(shape, PATTERNS.gray);
    expect(filled.width).toBe(8);
    expect(filled.litCount()).toBe(16);
    for (let y = 0; y < 8; y++) for (let x = 4; x < 8; x++) expect(filled.get(x, y)).toBe(0);
  });
});

describe('fillRoundPattern', () => {
  it('leaves the rounded corners clear', () => {
    const b = new Bitmap(10, 10);
    fillRoundPattern(b, 0, 0, 10, 10, 3, PATTERNS.gray);
    expect(b.get(0, 0)).toBe(0);
    expect(b.litCount()).toBeGreaterThan(0);
    expect(b.litCount()).toBeLessThan(50);
  });
});
