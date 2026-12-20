import { describeContents } from './functions';

describe('clipboard', () => {
  it('says what is on it', () => {
    expect(describeContents(null)).toBe('The clipboard is empty.');
    const one = {
      items: [{ id: 'a', label: 'Report' }],
      mode: 'copy' as const,
      source: 'Documents',
    };
    expect(describeContents(one)).toBe('Report, copied from Documents.');
    const two = {
      ...one,
      items: [...one.items, { id: 'b', label: 'Tune' }],
      mode: 'cut' as const,
      source: null,
    };
    expect(describeContents(two)).toBe('2 items, cut.');
  });
});
