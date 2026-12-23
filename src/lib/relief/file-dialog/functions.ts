import { FileEntry } from '../file-list/models';
import { MenuItem } from '../menu/models';
import { TreeNode } from '../tree/models';
import { FileFilter } from './models';

/** The nodes from the top of the tree down to `id`, or empty when it is not there. */
export function nodePath(nodes: readonly TreeNode[], id: string): TreeNode[] {
  for (const node of nodes) {
    if (node.id === id) return [node];
    const below = nodePath(node.children ?? [], id);
    if (below.length) return [node, ...below];
  }
  return [];
}

export const pathLabel = (path: readonly { label: string }[], name = ''): string =>
  [...path.map((n) => n.label), ...(name ? [name] : [])].join(' / ');

/** The branches to open so `id` shows in the tree. */
export const ancestorIds = (nodes: readonly TreeNode[], id: string): string[] =>
  nodePath(nodes, id).map((n) => n.id);

export const isFolder = (nodes: readonly TreeNode[], id: string): boolean =>
  nodePath(nodes, id).length > 0;

export const findByName = (files: readonly FileEntry[], name: string): FileEntry | null =>
  files.find((f) => f.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase()) ?? null;

/** `*` is any text and `?` any letter; brackets hold letters to choose from. Capitals do not matter. */
export function matchesPattern(name: string, pattern: string): boolean {
  const source = pattern
    .replace(/[.+^${}()|\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  try {
    return new RegExp(`^${source}$`, 'iu').test(name);
  } catch {
    return false;
  }
}

/** The folders, and the files that fit; every file without a filter. */
export const withinFilter = (
  files: readonly FileEntry[],
  filter: FileFilter | null,
  isAFolder: (id: string) => boolean,
): readonly FileEntry[] =>
  filter
    ? files.filter(
        ({ id, name }) =>
          isAFolder(id) || filter.patterns.some((pattern) => matchesPattern(name, pattern)),
      )
    : files;

export const filterMenu = (filters: readonly FileFilter[], chosen: string): readonly MenuItem[] =>
  filters.map(({ id, label }) => ({ value: id, label, checked: id === chosen }));
