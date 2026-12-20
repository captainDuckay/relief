import { dragOffset, itemWindows, restingSlots } from './functions';

describe('carousel layout', () => {
  it('rests one large, one medium and a sliver', () => {
    const windows = itemWindows(4, restingSlots(240), 0);
    expect(windows.map((w) => w?.width ?? 0)).toEqual([147, 63, 22, 0]);
  });

  it('stretches rather than moves past either end', () => {
    expect(dragOffset(-0.9, 5)).toBeCloseTo(-0.3);
    expect(dragOffset(2, 5)).toBe(2);
  });
});
