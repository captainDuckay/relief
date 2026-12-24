import { BRICK_COUNT, TOUR } from './constants';
import {
  allPlaced,
  bricksAt,
  drawBricks,
  moveBricks,
  pictureOf,
  pictureTargets,
  sendTo,
  targetsFor,
} from './functions';
import { Brick } from './models';

const stage = { width: 200, height: 170 };
const time = new Date(2026, 0, 1, 8, 9, 10);
const targetsOf = (name: (typeof TOUR)[number]) =>
  targetsFor(pictureOf(name, '', time, stage, BRICK_COUNT), BRICK_COUNT, stage);

describe('brick box', () => {
  it.each(TOUR)('has enough bricks for the %s', (name) => {
    const picture = pictureOf(name, '', time, stage, BRICK_COUNT);
    expect(pictureTargets(picture, stage).length).toBeLessThanOrEqual(BRICK_COUNT);
  });

  it('keeps a long word within the box', () => {
    const word = pictureOf('word', 'WWWWWWWW', time, stage, BRICK_COUNT);
    expect(word.litCount()).toBeLessThanOrEqual(BRICK_COUNT);
  });

  it('gives every brick a place of its own', () => {
    const places = new Set(targetsOf('cat').map(({ x, y }) => `${x},${y}`));
    expect(places.size).toBe(BRICK_COUNT);
  });

  it('builds the next picture from the same bricks', () => {
    let bricks: readonly Brick[] = sendTo(bricksAt(targetsOf('rocket')), targetsOf('house'));
    expect(allPlaced(bricks)).toBe(false);
    let ticks = 0;
    while (!allPlaced(bricks) && ticks++ < 200) bricks = moveBricks(bricks);
    expect(bricks.length).toBe(BRICK_COUNT);
    expect(drawBricks(bricks, stage).data).toEqual(
      drawBricks(bricksAt(targetsOf('house')), stage).data,
    );
  });

  it('leaves a brick alone when it is already in place', () => {
    const [brick] = sendTo(bricksAt([{ x: 3, y: 4 }]), [{ x: 3, y: 4 }]);
    expect(brick).toEqual({ x: 3, y: 4, toX: 3, toY: 4, wait: 0 });
  });
});
