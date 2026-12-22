import { tierText } from './functions';

describe('tierText', () => {
  it('counts device pixels per tile', () => {
    expect(tierText(3, 2)).toBe('grid tier, 6 device px per tile');
    expect(tierText(3, 1)).toBe('grid tier, 4 device px per tile');
  });
});
