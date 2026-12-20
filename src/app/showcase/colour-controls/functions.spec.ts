import { hueLabel } from './functions';

describe('hueLabel', () => {
  it('capitalises the hue name', () => {
    expect(hueLabel('graphite')).toBe('Graphite');
  });
});
