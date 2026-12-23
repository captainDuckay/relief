import { icon } from '../core/icons';
import { drawSignal, signalBars, signalWord } from './functions';

describe('signal', () => {
  it('lights a bar for every quarter, and one for any signal at all', () => {
    expect([0, 3, 50, 74, 100].map(signalBars)).toEqual([0, 1, 2, 3, 4]);
    expect(signalWord(3)).toBe('weak signal');
  });

  it('keeps the foot of the bars it does not reach', () => {
    expect(drawSignal(100).data).toEqual(icon('wifi').data);
    expect(drawSignal(0).litCount()).toBeGreaterThan(0);
    expect(drawSignal(0).litCount()).toBeLessThan(drawSignal(25).litCount());
  });
});
