import { fitMenus, foldMenus } from './functions';

describe('menu bar overflow', () => {
  it('shows every menu when there is room, or when unmeasured', () => {
    expect(fitMenus([20, 20, 20], 100, 25, 1)).toBe(3);
    expect(fitMenus([20, 20, 20], 0, 25, 1)).toBe(3);
  });

  it('keeps room for More when some do not fit', () => {
    expect(fitMenus([20, 20, 20, 20], 70, 25, 1)).toBe(2);
    expect(fitMenus([20, 20], 30, 25, 1)).toBe(0);
  });

  it('folds menus under their own names and remembers where each item came from', () => {
    const copy = { value: 'copy', label: 'Copy' };
    const { items, owners } = foldMenus([
      { label: 'Edit', items: [copy] },
      { label: 'Help', items: [{ value: 'about', label: 'About' }] },
    ]);
    expect(items.map((i) => i.label ?? '—')).toEqual(['Edit', 'Copy', '—', 'Help', 'About']);
    expect(items[0].disabled).toBe(true);
    expect(owners.get(copy)).toBe('Edit');
  });
});
