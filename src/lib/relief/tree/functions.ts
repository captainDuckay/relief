import { drawText } from '../core/font';
import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { INDENT_TILES, ROW_HEIGHT_TILES } from './constants';
import { TreeNode, TreeRow, TreeRowFace } from './models';
import { TreeCommand } from './types';

const ROW_INSET = 3;
const DISCLOSURE_WIDTH = 10;
/** How far right of its row's indent a press still lands on the triangle. */
const DISCLOSURE_HIT_WIDTH = 12;
const SHUT_OFFSET = 2;
const ICON_TEXT_GAP = 4;
const SELECTION_PADDING = 2;
const OPEN_TRIANGLE = Bitmap.fromRows(['#######', '.#####.', '..###..', '...#...']);
const SHUT_TRIANGLE = Bitmap.fromRows(['#...', '##..', '###.', '####', '###.', '##..', '#...']);
const STAY: TreeCommand = { kind: 'stay' };

const focusRow = (index: number): TreeCommand => ({ kind: 'focus', index });

const expandBranch = (id: string, open: boolean): TreeCommand => ({ kind: 'expand', id, open });

type KeyHandler = (
  rows: readonly TreeRow[],
  at: number,
  expanded: ReadonlySet<string>,
) => TreeCommand;

const TREE_KEYS: Readonly<Partial<Record<string, KeyHandler>>> = {
  ArrowDown: (rows, at) => focusRow(Math.min(rows.length - 1, at + 1)),
  ArrowUp: (_, at) => focusRow(Math.max(0, at - 1)),
  ArrowRight: (rows, at, expanded) => {
    const { node } = rows[at];
    if (!node.children) return STAY;
    if (!expanded.has(node.id)) return expandBranch(node.id, true);
    return at + 1 < rows.length ? focusRow(at + 1) : STAY;
  },
  ArrowLeft: (rows, at, expanded) => {
    const { node, parent } = rows[at];
    if (node.children && expanded.has(node.id)) return expandBranch(node.id, false);
    return parent ? focusRow(rows.findIndex((row) => row.node.id === parent)) : STAY;
  },
  Enter: (rows, at) => ({ kind: 'open', node: rows[at].node }),
};

/** The rows that show: every node whose branches are all open, in order. */
export function flattenTree(nodes: readonly TreeNode[], expanded: ReadonlySet<string>): TreeRow[] {
  const walk = (branch: readonly TreeNode[], level: number, parent: string | null): TreeRow[] =>
    branch.flatMap((node) => [
      { node, level, parent },
      ...(node.children && expanded.has(node.id) ? walk(node.children, level + 1, node.id) : []),
    ]);
  return walk(nodes, 0, null);
}

/** The row that takes Tab: the selected one, or the first. */
export const focusableNodeId = (rows: readonly TreeRow[], selected: string): string =>
  rows.some((row) => row.node.id === selected) ? selected : (rows[0]?.node.id ?? '');

/** The open branches with `id` opened, shut, or toggled when `open` is left out. */
export function withBranch(
  expanded: ReadonlySet<string>,
  id: string,
  open = !expanded.has(id),
): ReadonlySet<string> {
  const next = new Set(expanded);
  if (open) next.add(id);
  else next.delete(id);
  return next;
}

/** What `key` does on the row at `at`, following the tree pattern; null for keys a tree ignores. */
export const treeCommand = (
  key: string,
  rows: readonly TreeRow[],
  at: number,
  expanded: ReadonlySet<string>,
): TreeCommand | null => TREE_KEYS[key]?.(rows, at, expanded) ?? null;

/** Whether `x`, in tiles from the row's left, falls on the triangle of a row at `level`. */
export const isOnDisclosure = (x: number, level: number): boolean =>
  x < level * INDENT_TILES + DISCLOSURE_HIT_WIDTH;

/** A row: the triangle of a branch, the icon and the label; selected, icon and label invert. */
export function drawTreeRow({ row, width, expanded, selected }: TreeRowFace): Bitmap {
  const { node, level } = row;
  const bitmap = new Bitmap(width, ROW_HEIGHT_TILES);
  const indent = ROW_INSET + level * INDENT_TILES;
  if (node.children) {
    const triangle = expanded ? OPEN_TRIANGLE : SHUT_TRIANGLE;
    bitmap.blit(
      triangle,
      indent + (expanded ? 0 : SHUT_OFFSET),
      Math.floor((ROW_HEIGHT_TILES - triangle.height) / 2),
    );
  }
  const iconX = indent + DISCLOSURE_WIDTH;
  const textX = node.icon ? iconX + ICON_SIZE + ICON_TEXT_GAP : iconX;
  if (selected) {
    bitmap.fillRect(iconX - SELECTION_PADDING, 1, width - iconX, ROW_HEIGHT_TILES - 2);
  }
  if (node.icon) {
    bitmap.blit(
      icon(node.icon),
      iconX,
      Math.floor((ROW_HEIGHT_TILES - ICON_SIZE) / 2),
      selected ? 'clear' : 'or',
    );
  }
  drawText(bitmap, node.label, textX, Math.floor((ROW_HEIGHT_TILES - FONT_METRICS.ascent) / 2), {
    ink: selected ? 0 : 1,
    clipRight: width - ROW_INSET,
  });
  return bitmap;
}
