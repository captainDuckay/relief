/** A day of the shown month, where it sits in the grid, and its hit area as percentages of the grid. */
export interface CalendarDay {
  readonly iso: string;
  readonly day: number;
  readonly col: number;
  readonly row: number;
  readonly left: number;
  readonly top: number;
  readonly label: string;
}

/** A chosen range: a start, and an end that is '' while it is still open. */
export interface DateRange {
  readonly start: string;
  readonly end: string;
}

/** Everything the day grid draws, already resolved from inputs and state. */
export interface DayGridDrawing {
  readonly days: readonly CalendarDay[];
  readonly rows: number;
  readonly range: boolean;
  readonly start: string;
  readonly end: string;
  readonly today: string;
  readonly hovered: string;
  readonly focusRing: string;
}

/** Everything the year grid draws. */
export interface YearGridDrawing {
  readonly years: readonly number[];
  readonly shownYear: number;
  readonly thisYear: number;
  readonly hovered: number;
  readonly focusRing: number;
}

/** A hit area as percentages of its grid. */
export interface GridPlacement {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
