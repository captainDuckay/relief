import { SearchSuggestion } from '../../lib/relief';
import { DENSE_PITCH, DESTINATIONS, NARROW_VIEWPORT_PX, STANDARD_PITCH } from './constants';
import { CalendarEvent, EventDraft } from './models';
import { SettingsSection } from './types';

export function startingDensity(viewportWidth: number): string {
  return viewportWidth < NARROW_VIEWPORT_PX ? DENSE_PITCH : STANDARD_PITCH;
}

export function sectionTitle(section: SettingsSection): string {
  return DESTINATIONS.find((d) => d.id === section)?.label ?? '';
}

export function sectionOf(suggestion: SearchSuggestion): SettingsSection | undefined {
  return DESTINATIONS.find((d) => d.label === suggestion.detail)?.id as SettingsSection | undefined;
}

export function withEvent(events: readonly CalendarEvent[], draft: EventDraft): CalendarEvent[] {
  const event: CalendarEvent = {
    icon: 'bell',
    headline: draft.title.trim() || 'New event',
    supporting: 'Added just now',
    time: draft.time,
  };
  return [...events, event].sort((a, b) => a.time.localeCompare(b.time));
}

export function holidayText(start: string, end: string): string {
  return `${shortDate(start)} to ${shortDate(end)}`;
}

function shortDate(iso: string): string {
  return iso
    ? new Date(`${iso}T12:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' })
    : '…';
}
