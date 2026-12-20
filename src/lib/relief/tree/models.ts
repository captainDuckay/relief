import { IconName } from '../core/icons';
import { DragItem } from '../drag-drop/models';
import { DragMode } from '../drag-drop/types';

export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly children?: readonly TreeNode[];
}

/** A node as it shows in the tree: how deep it sits, and the branch it is in. */
export interface TreeRow {
  readonly node: TreeNode;
  readonly level: number;
  readonly parent: string | null;
}

/** What a tree row shows, for drawing it. */
export interface TreeRowFace {
  readonly row: TreeRow;
  readonly width: number;
  readonly expanded: boolean;
  readonly selected: boolean;
}

/** Something dragged and dropped on a node of the tree. */
export interface TreeDropEvent {
  readonly item: DragItem;
  readonly node: TreeNode;
  readonly mode: DragMode;
}
