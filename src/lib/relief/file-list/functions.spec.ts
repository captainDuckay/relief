import {
  fileDescription,
  fileDragItem,
  navigatedIndex,
  rangeBetween,
  sortFiles,
  toggledSort,
  visibleColumns,
  withToggled,
} from './functions';
import { FileEntry } from './models';

describe('file list', () => {
  const files: FileEntry[] = [
    { id: 'a', name: 'Pale', icon: 'document', kind: 'Text', size: 4 },
    { id: 'b', name: 'Dunes', icon: 'eye', kind: 'Picture', size: 86 },
    { id: 'c', name: 'Letters', icon: 'folder', kind: 'Folder' },
  ];

  it('sorts numbers by value and the rest as text', () => {
    const ids = (sorted: readonly FileEntry[]) => sorted.map((file) => file.id);
    expect(ids(sortFiles(files, { column: 'name', descending: false }))).toEqual(['b', 'c', 'a']);
    expect(ids(sortFiles(files, { column: 'size', descending: true }))).toEqual(['b', 'a', 'c']);
  });

  it('reverses the same column and starts another ascending', () => {
    expect(toggledSort({ column: 'name', descending: false }, 'name')).toEqual({
      column: 'name',
      descending: true,
    });
    expect(toggledSort({ column: 'name', descending: true }, 'size')).toEqual({
      column: 'size',
      descending: false,
    });
  });

  it('moves with the navigation keys within the list', () => {
    expect(navigatedIndex('ArrowDown', 2, 3)).toBe(2);
    expect(navigatedIndex('ArrowUp', -1, 3)).toBe(0);
    expect(navigatedIndex('End', 0, 3)).toBe(2);
    expect(navigatedIndex('Home', 0, 0)).toBeNull();
    expect(navigatedIndex('a', 0, 3)).toBeNull();
  });

  it('drops the Kind column when narrow and describes rows', () => {
    expect(visibleColumns(169).map((column) => column.id)).toEqual(['name', 'size']);
    expect(visibleColumns(170).map((column) => column.id)).toEqual(['name', 'kind', 'size']);
    expect(fileDescription(files[0])).toBe('Pale, Text, 4 K');
    expect(fileDescription(files[2])).toBe('Letters, Folder');
  });

  it('drags a row as its file', () => {
    expect(fileDragItem(files[1])).toEqual({
      id: 'b',
      label: 'Dunes',
      icon: 'eye',
      data: files[1],
    });
  });

  it('selects a range in either direction, and adds or takes out one', () => {
    expect(rangeBetween(['a', 'b', 'c'], 'c', 'b')).toEqual(['b', 'c']);
    expect(rangeBetween(['a', 'b', 'c'], 'gone', 'b')).toEqual(['b']);
    expect(withToggled(['a'], 'b')).toEqual(['a', 'b']);
    expect(withToggled(['a', 'b'], 'a')).toEqual(['b']);
  });
});
