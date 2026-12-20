import { IconName } from '../../lib/relief';

export interface CalendarEvent {
  readonly icon: IconName;
  readonly headline: string;
  readonly supporting: string;
  readonly time: string;
}

export interface EventDraft {
  readonly title: string;
  readonly time: string;
}
