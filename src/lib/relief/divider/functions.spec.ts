import { dividerBitmap } from './functions';

describe('dividerBitmap', () => {
  it('draws each variant', () => {
    expect(dividerBitmap(6, 'solid').litCount()).toBe(6);
    expect(dividerBitmap(6, 'dotted').litCount()).toBe(3);
    const double = dividerBitmap(6, 'double');
    expect(double.height).toBe(3);
    expect(double.litCount()).toBe(12);
  });
});
