import { columnsOf, foundApps, gridIndex } from './functions';
import { LauncherApp } from './models';

const apps: LauncherApp[] = [
  { id: 'writer', label: 'Writer', icon: 'app', keywords: ['document', 'office'] },
  { id: 'web', label: 'Web', icon: 'app', keywords: ['internet'] },
  { id: 'files', label: 'Files', icon: 'folder' },
];

describe('app launcher', () => {
  it('lists every app by name, and finds them by name or keyword', () => {
    expect(foundApps(apps, '').map((app) => app.id)).toEqual(['files', 'web', 'writer']);
    expect(foundApps(apps, 'w').map((app) => app.id)).toEqual(['web', 'writer']);
    expect(foundApps(apps, 'inter').map((app) => app.id)).toEqual(['web']);
    expect(foundApps(apps, 'paint')).toEqual([]);
  });

  it('counts the columns from where the items are', () => {
    expect(columnsOf([10, 10, 10, 60, 60])).toBe(3);
    expect(columnsOf([10, 10])).toBe(2);
    expect(columnsOf([])).toBe(0);
  });

  it('moves through the grid without leaving it, but for the way up', () => {
    const move = (step: Parameters<typeof gridIndex>[0], at: number) => gridIndex(step, at, 8, 3);
    expect(move('right', 7)).toBe(7);
    expect(move('left', 0)).toBe(0);
    expect(move('down', 1)).toBe(4);
    expect(move('down', 5)).toBe(7);
    expect(move('down', 6)).toBe(6);
    expect(move('up', 4)).toBe(1);
    expect(move('up', 2)).toBe(-1);
    expect(move('last', 0)).toBe(7);
  });
});
