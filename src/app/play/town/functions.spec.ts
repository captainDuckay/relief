import { Bitmap } from '../../../lib/relief';
import { seededRandom } from '../functions';
import { arrival, drawTown, live, settled, townGround } from './functions';
import { Resident } from './models';

const stage = { width: 200, height: 140 };

const liveFor = (
  resident: Resident,
  ground: Bitmap,
  ticks: number,
  night = false,
  seen: (r: Resident) => void = () => undefined,
): Resident => {
  const random = seededRandom(resident.id + 1);
  let next = resident;
  for (let i = 0; i < ticks; i++) {
    next = live(next, { ground, night, visitor: null }, random);
    seen(next);
  }
  return next;
};

describe('town', () => {
  const ground = townGround('Relief', stage);

  it('floats newcomers down to something solid', () => {
    const someone = liveFor(arrival(0, 100, 0, seededRandom(1)), ground, 1);
    expect(someone.mood).toBe('float');
    const home = settled(someone, ground);
    expect(ground.get(home.x, home.y)).toBe(0);
    expect(ground.get(home.x, home.y + 1)).toBe(1);
  });

  it('keeps everyone on the stage and out of the walls', () => {
    for (let id = 0; id < 24; id++) {
      const start = settled(arrival(id, 10 + id * 7.5, 0, seededRandom(id)), ground);
      liveFor(start, ground, 1500, false, ({ x, y }) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThan(stage.width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(ground.get(x, y)).toBe(0);
      });
    }
  });

  it('lets people climb the letters', () => {
    const start = settled(arrival(2, 6, 100, seededRandom(1)), ground);
    let highest = start.y;
    liveFor(start, ground, 4000, false, ({ y }) => (highest = Math.min(highest, y)));
    expect(highest).toBeLessThan(start.y - 20);
  });

  it('sends everyone to sleep at night and wakes them in the morning', () => {
    const asleep = liveFor(settled(arrival(1, 50, 0, seededRandom(1)), ground), ground, 600, true);
    expect(asleep.mood).toBe('sleep');
    expect(liveFor(asleep, ground, 200).mood).not.toBe('sleep');
  });

  it('lets people up when a new word lands on them', () => {
    const buried = { ...arrival(3, 100, 0, seededRandom(1)), y: stage.height - 6 };
    const wall = new Bitmap(stage.width, stage.height).fillRect(80, 60, 40, 80);
    const free = liveFor(buried, wall, 100);
    expect(wall.get(free.x, free.y)).toBe(0);
  });

  it('never draws outside the stage', () => {
    const edge = [arrival(0, 0, 0, seededRandom(1)), arrival(1, 199, 139, seededRandom(1))];
    const town = drawTown(ground, edge, true, 0);
    expect([town.width, town.height]).toEqual([stage.width, stage.height]);
  });
});
