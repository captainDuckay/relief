import { levelsAbove, newIsland, sculpt, seaGlints, sheetAt, sheetOffset } from './functions';

const stage = { width: 120, height: 90 };

describe('island', () => {
  const island = newIsland(stage, 11);

  it('stacks each sheet on the one below it', () => {
    const sheets = levelsAbove(0).map((level) => sheetAt(island, level));
    expect(sheets[0].litCount()).toBeGreaterThan(0);
    sheets.slice(1).forEach((sheet, i) => {
      expect(sheet.data.every((tile, at) => !tile || sheets[i].data[at])).toBe(true);
    });
  });

  it('drowns land when the sea rises', () => {
    const [low, high] = [0, 0.3].map((sea) => sheetAt(island, levelsAbove(sea)[0]).litCount());
    expect(high).toBeLessThan(low);
  });

  it('raises and digs, within its limits', () => {
    const at = { x: 60, y: 45 };
    const middle = at.y * stage.width + at.x;
    const flat = { ...stage, heights: new Float32Array(stage.width * stage.height).fill(0.5) };
    expect(sculpt(flat, at, 0.1).heights[middle]).toBeCloseTo(0.6);
    expect(sculpt(flat, at, -0.1).heights[middle]).toBeCloseTo(0.4);
    expect(sculpt(flat, at, 9).heights[middle]).toBe(1);
    expect(flat.heights[middle]).toBe(0.5);
  });

  it('keeps the light on the water off the land', () => {
    const shore = levelsAbove(0)[0];
    const land = sheetAt(island, shore);
    const glints = seaGlints(island, shore, 40);
    expect(glints.litCount()).toBeGreaterThan(0);
    expect(glints.data.some((tile, i) => tile && land.data[i])).toBe(false);
  });

  it('moves sheets by whole tiles', () => {
    const { x, y } = sheetOffset(3, { x: 0.37, y: -0.81 });
    expect([Number.isInteger(x), Number.isInteger(y)]).toEqual([true, true]);
  });
});
