import { nativeRangeInsets, sliderSize, valueRatio } from './functions';

describe('slider', () => {
  it('places the value between min and max, clamped, and at the start for an empty span', () => {
    expect(valueRatio(25, 0, 100)).toBe(0.25);
    expect(valueRatio(150, 0, 100)).toBe(1);
    expect(valueRatio(5, 5, 5)).toBe(0);
  });

  it('insets the native range to the handle travel and below the value band', () => {
    const { width, height } = sliderSize(100);
    const insets = nativeRangeInsets(100);
    expect((insets.side / 100) * width).toBeCloseTo(3);
    expect((insets.top / 100) * height).toBeCloseTo(16);
  });
});
