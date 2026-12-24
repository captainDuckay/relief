import { Bitmap } from '../../../lib/relief';
import { seededRandom } from '../functions';
import { SAND, STONE } from './constants';
import { crumble, fall, grainCount, hasStone, sceneOf } from './functions';
import { Gravity } from './types';

const settle = (world: Bitmap, steps: number, gravity: Gravity = 1): Bitmap => {
  const random = seededRandom(1);
  let next = world;
  for (let i = 0; i < steps; i++) next = fall(next, gravity, random);
  return next;
};

const grainsBetween = (world: Bitmap, top: number, bottom: number): number =>
  world.data.slice(top * world.width, bottom * world.width).filter((cell) => cell === SAND).length;

describe('sand box', () => {
  it('drops a grain to the floor and never loses one', () => {
    const box = new Bitmap(9, 9).fillRect(4, 0, 1, 6, SAND);
    const settled = settle(box, 30);
    expect(grainCount(settled)).toBe(6);
    expect(settled.get(4, 8)).toBe(SAND);
    expect(grainsBetween(settled, 0, 5)).toBe(0);
  });

  it('holds sand up on stone', () => {
    const box = new Bitmap(5, 6).hline(0, 3, 5, STONE).fillRect(2, 0, 1, 1, SAND);
    expect(settle(box, 20).get(2, 2)).toBe(SAND);
  });

  it('falls up once it is tipped over', () => {
    const box = new Bitmap(5, 6).fillRect(2, 5, 1, 1, SAND);
    expect(settle(box, 20, -1).get(2, 0)).toBe(SAND);
  });

  it('turns every stone into a grain', () => {
    const word = sceneOf('word', 'Hi', { width: 60, height: 60 });
    const stones = word.litCount();
    const sand = crumble(word, 1, seededRandom(1));
    expect(hasStone(sand)).toBe(false);
    expect(grainCount(sand)).toBe(stones);
  });

  it.each([
    { width: 200, height: 160 },
    { width: 97, height: 210 },
  ])('runs an hourglass empty without spilling on a stage of %o', (stage) => {
    const glass = sceneOf('hourglass', '', stage);
    const grains = grainCount(glass);
    expect(grains).toBeGreaterThan(500);
    const run = settle(glass, grains * 2 + stage.height * 2);
    expect(grainCount(run)).toBe(grains);
    expect(grainsBetween(run, 0, Math.floor(stage.height / 2) - 2)).toBe(0);
    for (let y = 0; y < stage.height; y++) {
      const row = run.data.slice(y * stage.width, (y + 1) * stage.width);
      const firstGrain = row.indexOf(SAND);
      if (firstGrain < 0) continue;
      expect(row.indexOf(STONE)).toBeLessThan(firstGrain);
      expect(row.lastIndexOf(STONE)).toBeGreaterThan(row.lastIndexOf(SAND));
    }
  });
});
