import { tierFor } from '../../../lib/relief';
import { tierText } from './functions';

describe('tierText', () => {
  it('counts device pixels per tile', () => {
    expect(tierText(3, 2)).toBe(`${tierFor(6)} tier, 6 device px per tile`);
    expect(tierText(3, 1.25)).toBe(`${tierFor(4)} tier, 4 device px per tile`);
  });
});
