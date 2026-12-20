import { ancestorIds, findByName, isFolder, nodePath, pathLabel } from './functions';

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
