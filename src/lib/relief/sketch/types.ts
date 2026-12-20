/** A position on a sketch, in pixels: x, then y. */
export type Point = readonly [number, number];

/** One continuous line of a drawing, pen down to pen up. */
export type Stroke = readonly Point[];
