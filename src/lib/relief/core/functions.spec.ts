import {
  changedBoxes,
  drawnTileSize,
  magnify,
  pixelToPointer,
  pointerToPixel,
  quietInk,
  revealOrder,
  revealScale,
  tileGeometry,
  wrappedIndex,
} from './functions';
import { Bitmap } from './raster';

describe('pointerToPixel', () => {
  const size = { width: 140, height: 114 };

  it('maps a pointer through the drawn box, not the nominal pitch', () => {
    const cssTile = tileGeometry(3, 1.25).cssTile;
    const box = {
      left: 36,
      top: 120,
      width: size.width * cssTile,
      height: size.height * cssTile,
    };
    const centreOfDay27 = {
      clientX: 36 + 130 * cssTile,
      clientY: 120 + 104 * cssTile,
    };
    expect(cssTile).not.toBe(3);
    expect(pointerToPixel(centreOfDay27, box, size)).toEqual({
      x: 130,
      y: 104,
    });
  });

  it('round-trips with pixelToPointer', () => {
    const box = { left: 10.5, top: -4, width: 448, height: 364.8 };
    const pixel = { x: 37.5, y: 81.25 };
    const back = pointerToPixel(pixelToPointer(pixel, box, size), box, size);
    expect(back.x).toBeCloseTo(pixel.x, 9);
    expect(back.y).toBeCloseTo(pixel.y, 9);
  });

  it('measures the tile size from the drawn box', () => {
    expect(drawnTileSize({ left: 0, top: 0, width: 448, height: 364.8 }, size)).toBeCloseTo(3.2, 9);
  });
});

describe('reveal', () => {
  it('orders tiles along the direction of arrival', () => {
    expect(revealOrder(0, 0, 10, 10, 'right')).toBe(0);
    expect(revealOrder(9, 0, 10, 10, 'right')).toBe(1);
    expect(revealOrder(9, 0, 10, 10, 'left')).toBe(0);
    expect(revealOrder(3, 7, 10, 10, 'scatter')).toBe(revealOrder(3, 7, 10, 10, 'scatter'));
  });

  it('hides a tile until its turn, then settles it at full size', () => {
    expect(revealScale(0.1, 1)).toBe(0);
    expect(revealScale(1, 1)).toBeCloseTo(1, 9);
  });
});

describe('changedBoxes', () => {
  it('splits changes far apart into separate boxes', () => {
    const before = new Bitmap(8, 20);
    const after = new Bitmap(8, 20);
    after.set(1, 0);
    after.set(6, 19);
    expect(changedBoxes(before, after, 4)).toEqual([
      { x0: 1, y0: 0, x1: 1, y1: 0 },
      { x0: 6, y0: 19, x1: 6, y1: 19 },
    ]);
    expect(changedBoxes(before, after, 40)).toEqual([{ x0: 1, y0: 0, x1: 6, y1: 19 }]);
  });
});

describe('magnify', () => {
  it('returns the bitmap itself at a factor of 1', () => {
    const b = new Bitmap(2, 2);
    expect(magnify(b, 1)).toBe(b);
    expect(magnify(b, 3).width).toBe(6);
  });
});

describe('wrappedIndex', () => {
  it('steps along and wraps round both ends', () => {
    expect(wrappedIndex(1, 1, 3)).toBe(2);
    expect(wrappedIndex(2, 1, 3)).toBe(0);
    expect(wrappedIndex(0, -1, 3)).toBe(2);
  });

  it('lands in range from outside it and for steps longer than the row', () => {
    expect(wrappedIndex(-1, 1, 3)).toBe(0);
    expect(wrappedIndex(-1, -1, 3)).toBe(1);
    expect(wrappedIndex(0, 7, 3)).toBe(1);
    expect(wrappedIndex(0, -7, 3)).toBe(2);
  });
});

describe('quietInk', () => {
  it('keeps a share of the step from the plane: towards white when multiplied, black when screened', () => {
    expect(quietInk('#808080', 0.75, 'multiply')).toBe('#a0a0a0');
    expect(quietInk('#6a6a6a', 0.5, 'screen')).toBe('#353535');
    expect(quietInk('rgb(92, 92, 92)', 1, 'multiply')).toBe('#5c5c5c');
  });

  it('returns colours it cannot read as they are', () => {
    expect(quietInk('oklch(0.5 0 0)', 0.75, 'multiply')).toBe('oklch(0.5 0 0)');
  });
});
