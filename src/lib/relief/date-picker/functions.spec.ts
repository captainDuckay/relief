import { dayForKey, pickInRange, toIso, weekRows, yearSlotForKey } from './functions';

describe('date picker calendar', () => {
  it('picks a range in three steps: start, end, start over', () => {
    expect(pickInRange({ start: '', end: '' }, '2026-12-09')).toEqual({
      start: '2026-12-09',
      end: '',
    });
    expect(pickInRange({ start: '2026-12-09', end: '' }, '2026-12-04')).toEqual({
      start: '2026-12-04',
      end: '2026-12-09',
    });
    expect(pickInRange({ start: '2026-12-04', end: '2026-12-09' }, '2026-12-20')).toEqual({
      start: '2026-12-20',
      end: '',
    });
  });

  it('counts Monday-first weeks', () => {
    expect(weekRows(new Date(2026, 11, 1))).toBe(5);
    expect(weekRows(new Date(2027, 1, 1))).toBe(4);
  });

  it('moves by week and month with the keyboard', () => {
    const christmasEve = new Date(2026, 11, 24);
    expect(toIso(dayForKey(christmasEve, 'ArrowDown')!)).toBe('2026-12-31');
    expect(toIso(dayForKey(christmasEve, 'PageDown')!)).toBe('2027-01-24');
    expect(dayForKey(christmasEve, 'a')).toBeNull();
  });

  it('turns the year page past either end', () => {
    expect(yearSlotForKey(1, -3)).toEqual({ pages: -1, slot: 10 });
    expect(yearSlotForKey(10, 3)).toEqual({ pages: 1, slot: 1 });
    expect(yearSlotForKey(4, 1)).toEqual({ pages: 0, slot: 5 });
  });
});
