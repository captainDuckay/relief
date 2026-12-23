import { fromOrigin, mapBox, mapScale, settled, sideForKey } from './functions';
import { DisplayPlace } from './models';

const laptop: DisplayPlace = { id: 'a', label: 'Laptop', x: 0, y: 0, width: 1600, height: 1000 };
const desk: DisplayPlace = { id: 'b', label: 'Desk', x: 1600, y: 0, width: 2560, height: 1440 };

const placeOf = (displays: readonly DisplayPlace[], id: string) => {
  const { x, y } = displays.find((display) => display.id === id)!;
  return { x, y };
};

describe('display map', () => {
  it('starts every arrangement at 0, 0', () => {
    const moved = fromOrigin([
      { ...laptop, x: -1600, y: 200 },
      { ...desk, x: 0, y: -40 },
    ]);
    expect(placeOf(moved, 'a')).toEqual({ x: 0, y: 240 });
    expect(placeOf(moved, 'b')).toEqual({ x: 1600, y: 0 });
  });

  it('draws neighbours edge to edge, inside the map', () => {
    const scale = mapScale([laptop, desk], 200, 90)!;
    const [left, right] = [laptop, desk].map((display) => mapBox(display, scale));
    expect(left.x + left.width).toBe(right.x);
    expect(left.x).toBeGreaterThan(0);
    expect(right.x + right.width).toBeLessThan(200);
    expect(right.y + right.height).toBeLessThan(90);
  });

  it('has no scale without displays or room', () => {
    expect(mapScale([], 200, 90)).toBeNull();
    expect(mapScale([laptop], 0, 90)).toBeNull();
  });

  it('puts a dropped display against the nearest side', () => {
    const above = settled([laptop, desk], { ...laptop, x: 2100, y: -900 });
    expect(placeOf(above, 'a').y).toBe(0);
    expect(placeOf(above, 'b').y).toBe(1000);
  });

  it('lines edges up when they are close', () => {
    const right = settled([laptop, desk], { ...laptop, x: 4300, y: 60 });
    expect(placeOf(right, 'a')).toEqual({ x: 2560, y: 0 });
  });

  it('never puts a display over a third one', () => {
    const third: DisplayPlace = { ...laptop, id: 'c', x: 4160, y: 0 };
    const arranged = settled([laptop, desk, third], { ...laptop, x: 4200, y: 0 });
    const c = placeOf(arranged, 'c');
    const a = placeOf(arranged, 'a');
    const apart = Math.abs(a.x - c.x) >= 1600 || Math.abs(a.y - c.y) >= 1000;
    expect(apart).toBe(true);
  });

  it('keeps a single display where it is', () => {
    expect(settled([laptop], { ...laptop, x: 500 })).toEqual([laptop]);
  });

  it('knows the arrow keys only', () => {
    expect(sideForKey('ArrowUp')).toBe('above');
    expect(sideForKey('Enter')).toBeNull();
  });
});
