import { IconName } from '../core/icons';

export interface SegmentOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: IconName;
}

/** A segment's hit box, as percentages of the drawn width. */
export interface SegmentBox {
  readonly left: number;
  readonly width: number;
}

/** Where each segment lies in the pill, in pixels, and its hit box. */
export interface SegmentLayout {
  readonly widths: readonly number[];
  readonly xs: readonly number[];
  readonly total: number;
  readonly boxes: readonly SegmentBox[];
}

export interface SegmentedDrawing {
  readonly options: readonly SegmentOption[];
  readonly layout: SegmentLayout;
  /** -1 when nothing is chosen, as for every index below. */
  readonly selectedIndex: number;
  readonly hoveredIndex: number;
  readonly focusedIndex: number;
}
