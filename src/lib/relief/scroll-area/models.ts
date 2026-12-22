/** The scroll bar's thumb, in tiles from the top of the bar. */
export interface ScrollThumb {
  readonly at: number;
  readonly length: number;
  /** The track it slides along, between the arrow boxes. */
  readonly track: number;
}

/** The edges of a box, in CSS pixels. */
export interface BoxEdges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** How far a viewport is scrolled, and how much of its content shows. */
export interface ScrollExtent {
  readonly top: number;
  readonly total: number;
  readonly visible: number;
}

/** Whether content is taller or wider than its viewport. */
export interface ScrollOverflow {
  readonly tall: boolean;
  readonly wide: boolean;
}
