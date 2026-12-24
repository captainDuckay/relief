import { cameraLight, coverCrop, develop, donutLight, planetLight } from './functions';

const stage = { width: 64, height: 64 };
const even = (light: number) => new Float32Array(stage.width * stage.height).fill(light);

describe('lens', () => {
  it.each([
    [0, 0],
    [0.25, 0.25],
    [0.5, 0.5],
    [1, 1],
  ])('lights a %d share of the tiles for that much light', (light, share) => {
    expect(develop(even(light), stage).litCount() / (stage.width * stage.height)).toBeCloseTo(
      share,
    );
  });

  it('leaves the far side of the planet darker than the side facing the sun', () => {
    const light = planetLight(stage, { around: 0, over: 0.4 });
    const at = (x: number, y: number) => light[y * stage.width + x];
    expect(at(27, 27)).toBeGreaterThan(at(39, 37));
  });

  it('sees through the hole of the donut', () => {
    const light = donutLight(stage, { around: 0, over: 0 });
    expect(light[32 * stage.width + 32]).toBe(0);
    expect(light.some((spot) => spot > 0.5)).toBe(true);
  });

  it('stretches a dim camera picture to the whole range', () => {
    const pixels = new Uint8ClampedArray(400).map((_, i) => 100 + Math.floor(i / 4) * 0.4);
    const light = cameraLight(pixels);
    expect(Math.min(...light)).toBe(0);
    expect(Math.max(...light)).toBe(1);
  });

  it('crops the camera instead of stretching it', () => {
    expect(coverCrop({ width: 640, height: 480 }, { width: 100, height: 100 })).toEqual({
      x: 80,
      y: 0,
      width: 480,
      height: 480,
    });
  });
});
