import { Bitmap } from '../../../lib/relief';
import {
  centred,
  drawPlan,
  firstDrawing,
  knittingPattern,
  layBricks,
  orderList,
  printableModel,
  trimmed,
} from './functions';

const HEADER_BYTES = 84;
const TRIANGLE_BYTES = 50;

type Point = readonly [number, number, number];

function trianglesOf(model: ArrayBuffer): Point[][] {
  const view = new DataView(model);
  return Array.from({ length: view.getUint32(80, true) }, (_, i) =>
    [0, 1, 2].map((corner) => {
      const at = HEADER_BYTES + i * TRIANGLE_BYTES + 12 + corner * 12;
      return [
        view.getFloat32(at, true),
        view.getFloat32(at + 4, true),
        view.getFloat32(at + 8, true),
      ] as const;
    }),
  );
}

const volumeOf = (triangles: readonly Point[][]): number =>
  triangles.reduce(
    (sum, [a, b, c]) =>
      sum +
      (a[0] * (b[1] * c[2] - b[2] * c[1]) -
        a[1] * (b[0] * c[2] - b[2] * c[0]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6,
    0,
  );

describe('workshop', () => {
  const heart = firstDrawing({ width: 60, height: 50 });

  it('covers every tile with exactly one brick', () => {
    const bricks = layBricks(heart);
    expect(bricks.reduce((sum, { width, height }) => sum + width * height, 0)).toBe(
      heart.litCount(),
    );
    const plan = drawPlan(bricks, heart);
    expect(plan.data.map((ink) => (ink ? 1 : 0))).toEqual(heart.data);
  });

  it('orders the fewest bricks for a plain block', () => {
    expect(orderList(layBricks(new Bitmap(8, 2).fillRect(0, 0, 8, 2)))).toEqual([
      { size: '2×4', count: 2 },
    ]);
  });

  it('models every tile on a plate, with all faces outwards', () => {
    const model = printableModel(new Bitmap(9, 9).fillRect(4, 4, 2, 1));
    const triangles = trianglesOf(model);
    expect(triangles.length).toBe(3 * 12);
    expect(model.byteLength).toBe(HEADER_BYTES + triangles.length * TRIANGLE_BYTES);
    const plate = 16 * 12 * 1.6;
    const tile = 3.5 * 3.5 * 2.2;
    expect(volumeOf(triangles)).toBeCloseTo(plate + 2 * tile, 1);
  });

  it('keeps the drawing the right way up in the model', () => {
    const corner = trimmed(Bitmap.fromRows(['##', '#.']));
    const tiles = trianglesOf(printableModel(corner)).slice(12);
    const highest = Math.max(...tiles.flat().map(([, y]) => y));
    const rightmostTop = tiles.flat().filter(([, y]) => y === highest);
    expect(Math.max(...rightmostTop.map(([x]) => x))).toBeGreaterThan(4);
  });

  it('knits from the bottom up, turning the work each row', () => {
    const lines = knittingPattern(Bitmap.fromRows(['##.', '#..'])).split('\n');
    expect(lines[0]).toBe('Cast on 8 stitches.');
    expect(lines[1]).toBe('Row 1 (right side): k4, p1, k3');
    expect(lines[2]).toBe('Row 2 (wrong side): p3, k2, p3');
  });

  it('has nothing to order from an empty board', () => {
    expect(layBricks(new Bitmap(10, 10))).toEqual([]);
    expect(trimmed(new Bitmap(10, 10)).width).toBe(0);
  });
});

describe('centred', () => {
  it('keeps a drawing in the middle when the stage changes size', () => {
    const drawing = new Bitmap(4, 4);
    drawing.set(2, 2, 1);

    const larger = centred(drawing, { width: 8, height: 6 });
    const smaller = centred(drawing, { width: 2, height: 2 });

    expect([larger.litCount(), larger.get(4, 3)]).toEqual([1, 1]);
    expect([smaller.litCount(), smaller.get(1, 1)]).toEqual([1, 1]);
  });
});
