import { DIAL } from './constants';
import { clockText, dialPoint, wrapStep } from './functions';

describe('alarm scene', () => {
  it('finds figures on the dial', () => {
    expect(dialPoint(0, 12).fx).toBeCloseTo(0.5);
    expect(dialPoint(0, 12).fy).toBeCloseTo(0.5 - DIAL.outer / DIAL.height);
    expect(dialPoint(3, 12).fx).toBeCloseTo(0.5 + DIAL.outer / DIAL.width);
  });

  it('wraps values around the dial', () => {
    expect(wrapStep(-1, 60)).toBe(59);
    expect(wrapStep(12, 12)).toBe(0);
  });

  it('pads the time', () => {
    expect(clockText(7, 5)).toBe('07:05');
  });
});
