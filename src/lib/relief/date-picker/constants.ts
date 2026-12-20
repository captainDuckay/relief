export const YEARS_PER_PAGE = 12;
export const YEAR_COLUMNS = 3;
/** The year view opens with the shown year here, in the second row, so there is room either side. */
export const SHOWN_YEAR_SLOT = 4;

/** Slots the arrow keys move in the year grid. */
export const YEAR_KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -YEAR_COLUMNS,
  ArrowDown: YEAR_COLUMNS,
};
