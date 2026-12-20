import { choosableIndexes, menuButtonIndex, menuMoveFor, moveMenuIndex } from './functions';
import { MenuItem } from './models';

describe('menu navigation', () => {
  const items: MenuItem[] = [
    { value: 'undo', label: 'Undo' },
    { divider: true },
    { value: 'cut', label: 'Cut' },
    { value: 'clear', label: 'Clear', disabled: true },
    { value: 'paste', label: 'Paste' },
  ];

  it('skips dividers and disabled items', () => {
    expect(choosableIndexes(items)).toEqual([0, 2, 4]);
  });

  it('wraps round from either end', () => {
    expect(moveMenuIndex(items, 4, 'next')).toBe(0);
    expect(moveMenuIndex(items, 0, 'previous')).toBe(4);
    expect(moveMenuIndex(items, 2, 'next')).toBe(4);
  });

  it('starts at the first or last item when nothing is active', () => {
    expect(moveMenuIndex(items, -1, 'next')).toBe(0);
    expect(moveMenuIndex(items, -1, 'previous')).toBe(4);
    expect(moveMenuIndex(items, 2, 'first')).toBe(0);
    expect(moveMenuIndex(items, 2, 'last')).toBe(4);
  });

  it('lands nowhere when nothing can be chosen', () => {
    expect(moveMenuIndex([{ divider: true }, { label: 'Off', disabled: true }], -1, 'next')).toBe(
      -1,
    );
  });

  it('maps only the navigation keys', () => {
    expect(menuMoveFor('ArrowDown')).toBe('next');
    expect(menuMoveFor('End')).toBe('last');
    expect(menuMoveFor('constructor')).toBeUndefined();
  });

  it('finds the button for an item past dividers', () => {
    expect(menuButtonIndex(items, 2)).toBe(1);
    expect(menuButtonIndex(items, 4)).toBe(3);
  });
});
