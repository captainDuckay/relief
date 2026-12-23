import {
  ancestorIds,
  findByName,
  isFolder,
  matchesPattern,
  nodePath,
  pathLabel,
  withinFilter,
} from './functions';

describe('file dialog paths', () => {
  const tree = [
    {
      id: 'hd',
      label: 'HD',
      children: [{ id: 'docs', label: 'Documents', children: [{ id: 'old', label: 'Old' }] }],
    },
  ];

  it('walks from the top of the tree to a folder', () => {
    expect(nodePath(tree, 'old').map((n) => n.id)).toEqual(['hd', 'docs', 'old']);
    expect(ancestorIds(tree, 'missing')).toEqual([]);
    expect(pathLabel(nodePath(tree, 'docs'), 'Report')).toBe('HD / Documents / Report');
    expect(isFolder(tree, 'docs')).toBe(true);
  });

  it('finds a file by name regardless of case', () => {
    const files = [{ id: 'r', name: 'Report', icon: 'document' as const, kind: 'Text' }];
    expect(findByName(files, ' report ')?.id).toBe('r');
    expect(findByName(files, 'Budget')).toBeNull();
  });
});

describe('kinds of files', () => {
  it('reads patterns the way programs write them', () => {
    expect(matchesPattern('Dunes.PNG', '*.png')).toBe(true);
    expect(matchesPattern('Dunes.jpg', '*.[jJ][pP][gG]')).toBe(true);
    expect(matchesPattern('Dunes.png.txt', '*.png')).toBe(false);
    expect(matchesPattern('Dunesxpng', '*.png')).toBe(false);
    expect(matchesPattern('a+b (1).txt', 'a+b (?).txt')).toBe(true);
    expect(matchesPattern('Dunes.png', '*.[')).toBe(false);
  });

  it('keeps folders whatever is shown', () => {
    const files = [
      { id: 'letters', name: 'Letters', icon: 'folder', kind: 'Folder' },
      { id: 'dunes', name: 'Dunes.png', icon: 'eye', kind: 'Picture' },
      { id: 'notes', name: 'Notes.txt', icon: 'document', kind: 'Text' },
    ] as const;
    const pictures = { id: 'pictures', label: 'Pictures', patterns: ['*.jpg', '*.png'] };
    const shown = withinFilter(files, pictures, (id) => id === 'letters');
    expect(shown.map(({ id }) => id)).toEqual(['letters', 'dunes']);
    expect(withinFilter(files, null, () => false)).toBe(files);
  });
});
