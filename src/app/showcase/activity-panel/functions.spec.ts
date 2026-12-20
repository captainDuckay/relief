import { activityMeters } from './functions';

describe('activityMeters', () => {
  it('reads the levels of the chosen period', () => {
    expect(activityMeters('week')).toEqual([
      { label: 'Focus', value: 0.48 },
      { label: 'Rest', value: 0.81 },
      { label: 'Play', value: 0.22 },
    ]);
  });

  it('falls back to today', () => {
    expect(activityMeters('decade')).toEqual(activityMeters('today'));
  });
});
