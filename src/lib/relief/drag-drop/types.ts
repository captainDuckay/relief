/** How a drag is being made: with a pointer, or picked up from the keyboard. */
export type DragMode = 'pointer' | 'keyboard';

/** Whether a drop target is under the drag, could take it, or neither. */
export type DropTargetState = 'over' | 'ready' | null;
