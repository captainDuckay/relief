import { drawLevel, filledSteps } from './functions';

describe('level display', () => {
  it('fills with the level and stays inside its bar', () => {
    expect([0, 1, 50, 100, 150].map(filledSteps)).toEqual([0, 1, 8, 16, 16]);
  });

  it('keeps its size at every level', () => {
    const at = (value: number) => drawLevel({ icon: 'volume', label: 'Volume', value });
    expect([at(0).width, at(0).height]).toEqual([at(100).width, at(100).height]);
    expect(at(100).litCount()).toBeGreaterThan(at(0).litCount());
  });
});
