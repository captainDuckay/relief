import { flattenTree, focusableNodeId, isOnDisclosure, treeCommand, withBranch } from './functions';
import { TreeNode } from './models';

describe('tree', () => {
  const nodes: TreeNode[] = [
    {
      id: 'hd',
      label: 'HD',
      children: [{ id: 'apps', label: 'Apps', children: [{ id: 'paint', label: 'Paint' }] }],
    },
    { id: 'trash', label: 'Trash' },
  ];
  const open = new Set(['hd']);
  const rows = flattenTree(nodes, open);

  it('shows the nodes of open branches only', () => {
    expect(rows.map((row) => [row.node.id, row.level, row.parent])).toEqual([
      ['hd', 0, null],
      ['apps', 1, 'hd'],
      ['trash', 0, null],
    ]);
    expect(focusableNodeId(rows, 'gone')).toBe('hd');
  });

  it('follows the tree keyboard pattern', () => {
    expect(treeCommand('ArrowDown', rows, 2, open)).toEqual({ kind: 'focus', index: 2 });
    expect(treeCommand('ArrowRight', rows, 1, open)).toEqual({
      kind: 'expand',
      id: 'apps',
      open: true,
    });
    expect(treeCommand('ArrowRight', rows, 0, open)).toEqual({ kind: 'focus', index: 1 });
    expect(treeCommand('ArrowRight', rows, 2, open)).toEqual({ kind: 'stay' });
    expect(treeCommand('ArrowLeft', rows, 0, open)).toEqual({
      kind: 'expand',
      id: 'hd',
      open: false,
    });
    expect(treeCommand('ArrowLeft', rows, 1, open)).toEqual({ kind: 'focus', index: 0 });
    expect(treeCommand('Enter', rows, 2, open)).toEqual({ kind: 'open', node: nodes[1] });
    expect(treeCommand('x', rows, 0, open)).toBeNull();
  });

  it('opens, shuts and toggles a branch', () => {
    expect([...withBranch(open, 'apps')]).toEqual(['hd', 'apps']);
    expect([...withBranch(open, 'hd')]).toEqual([]);
    expect([...withBranch(open, 'hd', true)]).toEqual(['hd']);
  });

  it('finds the triangle by indent', () => {
    expect(isOnDisclosure(22, 1)).toBe(true);
    expect(isOnDisclosure(23, 1)).toBe(false);
  });
});
