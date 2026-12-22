import { FONT_METRICS, PATTERNS, QUIET_INK } from './constants';
import { measureText, wrapText } from './font';
import { cornerInsets, tierFor, tileGeometry } from './functions';
import { Bitmap } from './raster';

describe('Bitmap', () => {
  it('quietens only the lit pixels of a rectangle, and flips quiet pixels off', () => {
    const b = new Bitmap(4, 1).fillRect(0, 0, 3, 1).quieten(1, 0, 3, 1);
    expect(Array.from(b.data)).toEqual([1, QUIET_INK, QUIET_INK, 0]);
    b.invertRect(0, 0, 4, 1);
    expect(Array.from(b.data)).toEqual([0, 0, 0, 1]);
  });

  it('draws pixel-stepped round corners', () => {
    const b = new Bitmap(10, 6).fillRound(0, 0, 10, 6, 3);
    expect(b.get(0, 0)).toBe(0);
    expect(b.get(2, 0)).toBe(1);
    expect(b.get(0, 2)).toBe(1);
    expect(cornerInsets(3)).toEqual([2, 1]);
  });

  it('knocks out with clear and flips with xor', () => {
    const b = new Bitmap(4, 4).fillRect(0, 0, 4, 4);
    b.blit(new Bitmap(2, 2).fillRect(0, 0, 2, 2), 1, 1, 'clear');
    expect(b.litCount()).toBe(12);
    b.invertRect(0, 0, 4, 4);
    expect(b.litCount()).toBe(4);
  });

  it('dithers half of the pixels away', () => {
    const b = new Bitmap(8, 8).fillRect(0, 0, 8, 8).maskPattern(0, 0, 8, 8, PATTERNS.gray);
    expect(b.litCount()).toBe(32);
  });
});

describe('Relief Sans', () => {
  it('measures with one pixel of tracking', () => {
    expect(measureText('I')).toBe(2);
    expect(measureText('II')).toBe(5);
    expect(FONT_METRICS.glyphHeight).toBe(10);
  });

  it('wraps at spaces within the width', () => {
    const lines = wrapText('Every pixel is a place', 50);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(measureText(line)).toBeLessThanOrEqual(50);
  });
});

describe('tile geometry', () => {
  it('snaps the pitch to whole device pixels', () => {
    const geo = tileGeometry(3.4, 2);
    expect(geo.device).toBe(7);
    expect(geo.cssTile).toBe(3.5);
  });

  it('picks the tier from device pixels', () => {
    expect(tierFor(4)).toBe('grid');
    expect(tierFor(6)).toBe('grid');
    expect(tierFor(12)).toBe('relief');
    expect(tierFor(24)).toBe('monument');
    expect(tileGeometry(12, 2).gap).toBeGreaterThanOrEqual(2);
  });

  it.each(
    [1, 1.25, 1.5, 2].flatMap((devicePixelRatio) =>
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 16, 24].flatMap((pitch) =>
        [1, 1.4, 2].map((supersample) => ({ pitch, devicePixelRatio, supersample })),
      ),
    ),
  )(
    'keeps space between tiles at pitch $pitch, density $devicePixelRatio, supersample $supersample',
    ({ pitch, devicePixelRatio, supersample }) => {
      const { device, gap } = tileGeometry(pitch, devicePixelRatio, 1, supersample);
      const screenGap = gap / supersample;
      const screenInk = (device - gap) / supersample;
      expect(screenGap).toBeGreaterThanOrEqual(1);
      expect(screenInk).toBeGreaterThan(screenGap);
    },
  );

  it('draws a pitch too small for a gap at four device pixels, also when zoomed out', () => {
    expect(tileGeometry(3, 1)).toMatchObject({ device: 4, gap: 1, cssTile: 4 });
    expect(tileGeometry(2, 2)).toMatchObject({ device: 4, gap: 1, cssTile: 2 });
    expect(tileGeometry(3, 0.5)).toMatchObject({ device: 4, gap: 1, cssTile: 8 });
  });

  it('keeps the size of the smallest tile when supersampled', () => {
    expect(tileGeometry(2, 1, 1, 2).cssTile).toBe(tileGeometry(2, 1).cssTile);
  });
});

describe('Bitmap.line', () => {
  it('draws a gap-free staircase including both ends', () => {
    const b = new Bitmap(10, 10).line(0, 0, 9, 4);
    expect(b.get(0, 0)).toBe(1);
    expect(b.get(9, 4)).toBe(1);
    for (let x = 0; x < 10; x++) {
      let lit = 0;
      for (let y = 0; y < 10; y++) lit += b.get(x, y);
      expect(lit).toBe(1);
    }
  });

  it('draws the same pixels in either direction', () => {
    const a = new Bitmap(12, 12).line(1, 10, 10, 2);
    const b = new Bitmap(12, 12).line(10, 2, 1, 10);
    expect(a.litCount()).toBe(b.litCount());
  });
});
