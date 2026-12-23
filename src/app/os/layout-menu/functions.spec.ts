import { layoutMenu, nextLayout } from './functions';

describe('keyboard layouts', () => {
  const layouts = [
    { id: 'dk', name: 'Danish', short: 'DA' },
    { id: 'us', name: 'English, US', short: 'US' },
  ];

  it('goes round', () => {
    expect(nextLayout(layouts, 'dk')).toBe('us');
    expect(nextLayout(layouts, 'us')).toBe('dk');
    expect(nextLayout([], 'dk')).toBe('dk');
  });

  it('ticks the one in use', () => {
    expect(layoutMenu(layouts, 'us').map(({ checked }) => checked)).toEqual([false, true]);
  });
});
