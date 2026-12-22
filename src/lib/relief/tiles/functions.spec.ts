import { MAX_CANVAS } from '../core/constants';
import { canvasSupersample, paintOwner, revealProgress } from './functions';

describe('canvasSupersample', () => {
  it('supersamples small bitmaps', () => {
    expect(canvasSupersample(2, 2, 3, { width: 10, height: 10 })).toBe(2);
  });

  it('gives up supersampling before passing the largest canvas, never the device ratio', () => {
    const size = { width: 1000, height: 10 };
    expect(canvasSupersample(1, 2, 3.5, { width: 800, height: 10 })).toBeCloseTo(
      MAX_CANVAS / 3200,
      9,
    );
    expect(canvasSupersample(1, 2, 6, { width: 500, height: 10 })).toBeCloseTo(
      MAX_CANVAS / 3000,
      9,
    );
    expect(canvasSupersample(2, 2, 3, size)).toBe(1);
  });
});

describe('revealProgress', () => {
  it('clamps to the reveal', () => {
    expect(revealProgress(50, 100, 900)).toBe(0);
    expect(revealProgress(550, 100, 900)).toBe(0.5);
    expect(revealProgress(2000, 100, 900)).toBe(1);
  });
});

describe('paintOwner', () => {
  it('names the nearest Relief component, past tiles and plain elements', () => {
    const button = document.createElement('rl-button');
    const text = document.createElement('rl-text');
    const tiles = document.createElement('rl-tiles');
    const wrapper = document.createElement('div');
    button.append(wrapper);
    wrapper.append(tiles);
    expect(paintOwner(tiles)).toBe('rl-button');
    text.append(tiles);
    expect(paintOwner(tiles)).toBe('rl-text');
    expect(paintOwner(document.createElement('rl-tiles'))).toBe('unknown');
  });
});
