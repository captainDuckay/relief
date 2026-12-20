import { BigIconName } from '../core/types';
import { IconName } from '../core/icons';
import { DragMode } from './types';

/** What is being dragged. The ghost shows its big icon, or its icon and label. */
export interface DragItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly bigIcon?: BigIconName;
  readonly data?: unknown;
}

/** An item let go over a drop target that takes it. */
export interface DropEvent {
  readonly item: DragItem;
  readonly target: string;
  readonly mode: DragMode;
}

/** How a drag ended: on a target, or cancelled when `target` is null. */
export interface DragResult {
  readonly item: DragItem;
  readonly target: string | null;
  readonly mode: DragMode;
}

export interface DragPoint {
  readonly x: number;
  readonly y: number;
}

/** A rectangle in CSS pixels of the viewport. */
export interface DragBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface TargetBox {
  readonly id: string;
  readonly box: DragBox;
}

export interface ActiveDrag {
  readonly item: DragItem;
  readonly mode: DragMode;
  readonly point: DragPoint;
}

/** A drop target as the drag-and-drop store sees it. */
export interface DropTargetRegistration {
  id(): string;
  label(): string;
  readonly element: HTMLElement;
  accepts(item: DragItem): boolean;
  drop(item: DragItem, mode: DragMode): void;
}
