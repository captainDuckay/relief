import {
  areaBetween,
  areaSize,
  drawFrameSide,
  isWorthPicking,
  middleArea,
  movedArea,
  pulledArea,
} from './functions';

const screen = [300, 200] as const;
const area = { x: 50, y: 40, width: 100, height: 60 };

describe('picking an area of the screen', () => {
  it('begins in the middle', () => {
    expect(middleArea([300, 200])).toEqual({ x: 75, y: 50, width: 150, height: 100 });
  });

  it('is what lies between two points, whichever came first, on the screen', () => {
    const expected = { x: 10, y: 0, width: 290, height: 90 };
    expect(areaBetween({ x: 10, y: -5 }, { x: 400, y: 90 }, [...screen])).toEqual(expected);
    expect(areaBetween({ x: 400, y: 90 }, { x: 10, y: -5 }, [...screen])).toEqual(expected);
  });

  it('is not a click', () => {
    expect(isWorthPicking({ x: 0, y: 0, width: 2, height: 90 })).toBe(false);
    expect(isWorthPicking(area)).toBe(true);
  });

  it('stays on the screen when it is moved', () => {
    expect(movedArea(area, { x: 500, y: -500 }, [...screen])).toEqual({ ...area, x: 200, y: 0 });
  });

  it('keeps the opposite corner where it is when a corner is pulled', () => {
    expect(pulledArea(area, 'nw', { x: -20, y: 10 }, [...screen])).toEqual({
      x: 30,
      y: 50,
      width: 120,
      height: 50,
    });
    expect(pulledArea(area, 'se', { x: 900, y: -900 }, [...screen])).toEqual({
      ...area,
      width: 250,
      height: 8,
    });
  });

  it('leaves the other direction alone when a side is pulled', () => {
    expect(pulledArea(area, 'e', { x: 10, y: 30 }, [...screen])).toEqual({ ...area, width: 110 });
  });

  it('says its size in pixels', () => {
    expect(areaSize(area, 3)).toBe('300 × 180');
  });

  it('draws a side as two lines', () => {
    const side = drawFrameSide(5, true);
    expect([side.get(0, 2), side.get(1, 2), side.get(2, 2)]).toEqual([1, 0, 1]);
  });
});
