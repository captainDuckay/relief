import { measureText } from '../core/font';
import { nearestBoundary, wordAt } from './functions';

describe('text field metrics', () => {
  it('finds the word around an index', () => {
    expect(wordAt('Ada Lovelace', 6)).toEqual([4, 12]);
  });

  it('places the caret at the nearest character boundary', () => {
    expect(nearestBoundary('Ada', measureText('Ad') + 0.4)).toBe(2);
    expect(nearestBoundary('Ada', 999)).toBe(3);
  });
});
