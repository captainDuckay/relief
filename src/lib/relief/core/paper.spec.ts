import { paperClip } from './paper';
import { Bitmap } from './raster';

const corners = (clip: string | null): number[][] =>
  [
    ...(clip ?? '').matchAll(
      /calc\(var\(--rl-u\) \* ([-.\d]+)\) calc\(var\(--rl-u\) \* ([-.\d]+)\)/g,
    ),
  ].map(([, x, y]) => [Number(x), Number(y)]);

/** Whether a clip covers the middle of a tile, by the even-odd rule along its row. */
function covers(clip: string | null, x: number, y: number): boolean {
  const points = corners(clip);
  const crossings = points.filter(([x1, y1], i) => {
    const [, y2] = points[(i + 1) % points.length];
    return y1 > y + 0.5 !== y2 > y + 0.5 && x1 > x + 0.5;
  });
  return crossings.length % 2 === 1;
}

const coverage = (clip: string | null, { width, height }: Bitmap): string[] =>
  Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => (covers(clip, x, y) ? '#' : '.')).join(''),
  );

describe('paperClip', () => {
  it('leaves out the two tiles a hard shadow leaves open', () => {
    const frame = Bitmap.fromRows(['####.', '#..##', '#..##', '#####', '.####']);
    expect(coverage(paperClip(frame), frame)).toEqual([
      '####.',
      '#####',
      '#####',
      '#####',
      '.####',
    ]);
  });

  it('covers a round frame exactly as far as its filled shape', () => {
    for (const [width, height, radius] of [
      [40, 24, 12],
      [24, 60, 12],
      [31, 17, 5],
    ]) {
      const frame = new Bitmap(width, height).frameRound(0, 0, width, height, radius);
      const filled = new Bitmap(width, height).fillRound(0, 0, width, height, radius);
      expect(coverage(paperClip(frame), frame)).toEqual(
        Array.from({ length: height }, (_, y) =>
          Array.from({ length: width }, (_, x) => (filled.get(x, y) ? '#' : '.')).join(''),
        ),
      );
    }
  });

  it('reaches past the box it is on, and spends corners only where the outline steps', () => {
    const frame = new Bitmap(100, 80).frameRect(0, 0, 100, 80);
    expect(corners(paperClip(frame))).toEqual([
      [100.25, -0.25],
      [100.25, 80.25],
      [-0.25, 80.25],
      [-0.25, -0.25],
    ]);
  });

  it('covers the whole box until there is an outline', () => {
    expect(paperClip(null)).toBeNull();
    expect(paperClip(new Bitmap(4, 4))).toBeNull();
  });
});
