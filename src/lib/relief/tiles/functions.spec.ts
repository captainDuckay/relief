import { MAX_CANVAS } from '../core/constants';
import { canvasScale, revealProgress } from './functions';

describe('canvasScale', () => {
  it('supersamples small bitmaps', () => {
    expect(canvasScale(2, 2, 3, { width: 10, height: 10 })).toBe(4);
  });

  it('gives up supersampling before passing the largest canvas, never the device ratio', () => {
    const size = { width: 1000, height: 10 };
    expect(canvasScale(1, 2, 3, size)).toBeCloseTo(MAX_CANVAS / 3000, 9);
    expect(canvasScale(2, 2, 3, size)).toBe(2);
  });
});

describe('revealProgress', () => {
  it('clamps to the reveal', () => {
    expect(revealProgress(50, 100, 900)).toBe(0);
    expect(revealProgress(550, 100, 900)).toBe(0.5);
    expect(revealProgress(2000, 100, 900)).toBe(1);
  });
});
