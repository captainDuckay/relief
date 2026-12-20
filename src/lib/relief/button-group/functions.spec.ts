import { arrowStep, itemRadii, squeezedWidths } from './functions';

describe('button group', () => {
  const options = [
    { value: 'a', label: 'Day' },
    { value: 'b', label: 'Week' },
    { value: 'c', label: 'Month' },
  ];
  const sum = (widths: readonly number[]) => widths.reduce((total, w) => total + w, 0);

  it('widens a pressed button by borrowing from its neighbours, keeping the row length', () => {
    const rest = squeezedWidths(options, -1);
    for (const pressed of [0, 1, 2]) {
      const squeezed = squeezedWidths(options, pressed);
      expect(sum(squeezed)).toBe(sum(rest));
      expect(squeezed[pressed]).toBeGreaterThan(rest[pressed]);
    }
  });

  it('rounds the outer ends, keeps inner ends tight, and makes the chosen one a pill', () => {
    expect(itemRadii(false, true, false).left).toBeGreaterThan(itemRadii(false, false, false).left);
    expect(itemRadii(true, false, false)).toEqual({ left: 10, right: 10 });
  });

  it('steps focus with the left and right arrows only', () => {
    expect(arrowStep('ArrowRight')).toBe(1);
    expect(arrowStep('ArrowDown')).toBe(0);
  });
});
