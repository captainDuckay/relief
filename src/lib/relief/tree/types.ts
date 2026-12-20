import { DragItem } from '../drag-drop/models';
import { TreeNode } from './models';

/** What a key does in a tree. */
export type TreeCommand =
  | { readonly kind: 'focus'; readonly index: number }
  | { readonly kind: 'expand'; readonly id: string; readonly open: boolean }
  | { readonly kind: 'open'; readonly node: TreeNode }
  | { readonly kind: 'stay' };

/** Whether a node takes a dragged item. */
export type TreeDropRule = (item: DragItem, node: TreeNode) => boolean;
