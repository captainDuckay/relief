import { drawDockName } from './functions';

describe('dock', () => {
  it('draws every name an even number of tiles wide, so it centres over its icon on the grid', () => {
    for (const label of ['Mail', 'Paint', 'Trash', 'Relief HD', 'Alarm Clock']) {
      expect(drawDockName(label).width % 2).toBe(0);
    }
  });

  it('steps the corners of a name in by two tiles, then one, as its paper is cut', () => {
    const name = drawDockName('Mail');
    const inkedColumns = (row: number) =>
      [...Array(name.width).keys()].filter((x) => name.get(x, row) === 1);
    const rows = [0, 1, 2, name.height - 3, name.height - 2, name.height - 1];

    expect(rows.map((row) => inkedColumns(row)[0])).toEqual([2, 1, 0, 0, 1, 2]);
    expect(rows.map((row) => name.width - 1 - inkedColumns(row).at(-1)!)).toEqual([
      2, 1, 0, 0, 1, 2,
    ]);
  });
});
