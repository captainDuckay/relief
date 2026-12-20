import { snapToTiles } from './functions';

describe('snapToTiles', () => {
  it('snaps to the nearest tile and shifts by the hot spot', () => {
    expect(snapToTiles(10, 3, 0)).toBe(9);
    expect(snapToTiles(10, 3, 2)).toBe(3);
  });
});
