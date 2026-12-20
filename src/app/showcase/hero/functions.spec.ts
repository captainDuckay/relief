import { cameraTurnFor, easeInOut, startingSceneIndex } from './functions';

describe('hero', () => {
  it('starts the reel at the scene the query names', () => {
    expect(startingSceneIndex('?scene=paint')).toBe(3);
    expect(startingSceneIndex('?scene=nowhere')).toBe(0);
    expect(startingSceneIndex('')).toBe(0);
  });

  it('turns the camera at every cut and once more per even lap', () => {
    expect([0, 1, 2, 3].map((i) => cameraTurnFor(i, 3))).toEqual([
      'tilt-left',
      'tilt-right',
      'tilt-left',
      'tilt-right',
    ]);
    expect([0, 1, 2, 3].map((i) => cameraTurnFor(i, 2))).toEqual([
      'tilt-left',
      'tilt-right',
      'tilt-right',
      'tilt-left',
    ]);
  });

  it('eases in and out', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
  });
});
