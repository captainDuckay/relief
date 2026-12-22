import {
  canvasStrips,
  changedBoxes,
  drawnTileSize,
  gaussianKernel,
  hollowHole,
  litBounds,
  magnify,
  parseRgba,
  pixelToPointer,
  pointerToPixel,
  quietInk,
  revealOrder,
  revealScale,
  tileFillFraction,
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

describe('parseRgba', () => {
  it('parses hex, short hex, hex alpha, rgb, and rgba formats', () => {
    expect(parseRgba('#1a2b3c')).toEqual([0x1a, 0x2b, 0x3c, 1]);
    expect(parseRgba('#abc')).toEqual([0xaa, 0xbb, 0xcc, 1]);
    expect(parseRgba('#10203080')).toEqual([0x10, 0x20, 0x30, 0x80 / 255]);
    expect(parseRgba('rgba(10, 20, 30, 0.25)')).toEqual([10, 20, 30, 0.25]);
    expect(parseRgba('rgb(10 20 30 / 50%)')).toEqual([10, 20, 30, 0.5]);
    expect(parseRgba('oklch(0.5 0 0)')).toBeUndefined();
  });
});

describe('litBounds and hollowHole', () => {
  it('returns null for empty bitmaps and tight bounds for lit tiles', () => {
    const empty = new Bitmap(20, 20);
    expect(litBounds(empty)).toBeNull();

    const b = new Bitmap(40, 30);
    b.set(5, 3);
    b.set(27, 19);
    expect(litBounds(b)).toEqual({ x0: 5, y0: 3, x1: 27, y1: 19, litCount: 2 });
  });

  it('finds the exact empty interior of a hollow frame in both exact and coarse modes', () => {
    for (const [w, h] of [
      [14, 14],
      [80, 60],
    ]) {
      const frame = new Bitmap(w, h);
      frame.frameRect(0, 0, w, h, 2);
      const bounds = litBounds(frame)!;
      expect(hollowHole(frame, bounds, 6, 6)).toEqual({
        x0: 2,
        y0: 2,
        x1: w - 3,
        y1: h - 3,
      });
    }
  });
});

describe('canvasStrips', () => {
  it('returns empty strips for an unlit bitmap', () => {
    const geo = tileGeometry(3, 2, 1);
    expect(canvasStrips(new Bitmap(32, 32), geo).strips).toEqual([]);
  });

  it('partitions a large hollow frame into four disjoint strips with non-overlapping shadow rects', () => {
    const frame = new Bitmap(160, 120);
    frame.frameRect(0, 0, 160, 120, 2);
    const geo = tileGeometry(3, 2, 1);
    const layout = canvasStrips(frame, geo);

    expect(layout.hole).not.toBeNull();
    expect(layout.strips.length).toBe(4);
    for (let i = 0; i < layout.strips.length; i++) {
      for (let j = i + 1; j < layout.strips.length; j++) {
        const a = layout.strips[i].shadow;
        const b = layout.strips[j].shadow;
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(overlapX <= 0 || overlapY <= 0).toBe(true);
      }
    }
  });

  it('tight-crops sparse bitmaps when cropping saves memory', () => {
    const sparse = new Bitmap(200, 120);
    sparse.fillRect(10, 10, 20, 20);
    const geo = tileGeometry(3, 2, 1);
    const layout = canvasStrips(sparse, geo);

    expect(layout.strips.length).toBe(1);
    expect(layout.strips[0].ink.w).toBe(20 * geo.device);
    expect(layout.strips[0].ink.h).toBe(20 * geo.device);
  });

  it('snaps ink and shadow rects to whole CSS pixels at integer DPR even when margin is odd', () => {
    const block = new Bitmap(32, 32);
    block.fillRect(0, 0, 32, 32);
    const geo = tileGeometry(3, 2, 1);
    expect(geo.margin % 2).toBe(1);
    const { strips } = canvasStrips(block, geo);
    for (const { ink, shadow } of strips) {
      expect(Number.isInteger(ink.x / 2)).toBe(true);
      expect(Number.isInteger(ink.y / 2)).toBe(true);
      expect(Number.isInteger(ink.w / 2)).toBe(true);
      expect(Number.isInteger(ink.h / 2)).toBe(true);
      expect(Number.isInteger(shadow.x / 2)).toBe(true);
      expect(Number.isInteger(shadow.y / 2)).toBe(true);
      expect(Number.isInteger(shadow.w / 2)).toBe(true);
      expect(Number.isInteger(shadow.h / 2)).toBe(true);
    }
  });
});

describe('tileFillFraction and gaussianKernel', () => {
  it('reduces fill fraction for gapped and rounded tiles', () => {
    expect(tileFillFraction(tileGeometry(4, 1))).toBe(9 / 16);
    const rounded = tileGeometry(6, 2);
    const inkSide = (rounded.device - rounded.gap) / rounded.device;
    expect(tileFillFraction(rounded)).toBeGreaterThan(0);
    expect(tileFillFraction(rounded)).toBeLessThan(inkSide * inkSide);
  });

  it('builds a normalized kernel centred on the tile', () => {
    const k = gaussianKernel(1.5);
    let sum = 0;
    let moment = 0;
    for (let i = -k.radius; i <= k.radius; i++) {
      const w = k.weights[i + k.radius];
      sum += w;
      moment += i * w;
    }
    expect(sum).toBeCloseTo(1, 6);
    expect(moment).toBeCloseTo(0, 6);
  });
});
