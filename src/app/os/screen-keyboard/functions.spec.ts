import { isInTheWay } from './functions';

describe('isInTheWay', () => {
  it('is true for a field under the keyboard', () => {
    expect(isInTheWay({ top: 700, bottom: 740 }, 800, 300)).toBe(true);
    expect(isInTheWay({ top: 300, bottom: 340 }, 800, 300)).toBe(false);
  });

  it('stays at the bottom when it would cover the field at the top too', () => {
    expect(isInTheWay({ top: 100, bottom: 780 }, 800, 300)).toBe(false);
  });
});
