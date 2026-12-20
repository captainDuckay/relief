import { paletteBitmap, swatchesBitmap } from './functions';

describe('paint scene bitmaps', () => {
  it('inverts the chosen tool in the palette', () => {
    const plain = paletteBitmap(-1);
    const pen = paletteBitmap(2);
    expect(plain.get(1, 17)).toBe(0);
    expect(pen.get(1, 17)).toBe(1);
  });

  it('frames the chosen swatch', () => {
    expect(swatchesBitmap(-1).get(0, 0)).toBe(0);
    expect(swatchesBitmap(0).get(0, 0)).toBe(1);
  });
});
