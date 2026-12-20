/** The part of the time being set: one readout box each, and one ring of the dial. */
export type TimeField = 'hours' | 'minutes';

/** What wears a focus ring: a readout box, the dial, or nothing. */
export type TimeFocus = '' | TimeField | 'dial';

/** What is typed in the hour and minute boxes while they are edited. */
export type TimeDrafts = readonly [string, string];
