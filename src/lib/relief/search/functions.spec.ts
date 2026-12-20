import { cycleIndex, matchSuggestions, normalizedQuery } from './functions';

describe('search matching', () => {
  const suggestions = [{ label: 'Pale planes' }, { label: 'Planes shared' }, { label: 'Pitch' }];

  it('puts labels that start with the query first', () => {
    const labels = matchSuggestions(suggestions, normalizedQuery(' PLA ')).map((s) => s.label);
    expect(labels).toEqual(['Planes shared', 'Pale planes']);
  });

  it('cycles the active option from none to either end', () => {
    expect(cycleIndex(-1, 3, 1)).toBe(0);
    expect(cycleIndex(-1, 3, -1)).toBe(2);
    expect(cycleIndex(2, 3, 1)).toBe(0);
  });
});
