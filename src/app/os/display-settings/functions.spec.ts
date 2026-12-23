import { keepLine, refreshRateOptions, resolutionOptions, scaleOptions } from './functions';

describe('display settings', () => {
  it('names what a display can do', () => {
    expect(resolutionOptions(['1600x1000'])).toEqual([
      { value: '1600x1000', label: '1600 × 1000' },
    ]);
    expect(scaleOptions([1, 1.5]).map(({ label }) => label)).toEqual(['100%', '150%']);
    expect(refreshRateOptions([60])).toEqual([{ value: '60', label: '60 Hz' }]);
  });

  it('counts down to the last second', () => {
    expect(keepLine(15)).toContain('15 seconds');
    expect(keepLine(1)).toContain('1 second.');
  });
});
