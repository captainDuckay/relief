import { tabIndexForKey } from './functions';

describe('tabs', () => {
  it('moves along the tabs with the arrow keys, wrapping round', () => {
    expect(tabIndexForKey('ArrowRight', 2, 3)).toBe(0);
    expect(tabIndexForKey('ArrowLeft', 0, 3)).toBe(2);
  });

  it('jumps to either end with Home and End', () => {
    expect(tabIndexForKey('Home', 1, 3)).toBe(0);
    expect(tabIndexForKey('End', 1, 3)).toBe(2);
  });

  it('ignores other keys and empty bars', () => {
    expect(tabIndexForKey('ArrowDown', 1, 3)).toBeNull();
    expect(tabIndexForKey('ArrowRight', -1, 0)).toBeNull();
  });
});
