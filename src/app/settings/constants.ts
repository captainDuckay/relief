import { DrawerDestination, NavDestination, SearchSuggestion } from '../../lib/relief';
import { CalendarEvent } from './models';

export const NARROW_VIEWPORT_PX = 640;
export const DENSE_PITCH = '2';
export const STANDARD_PITCH = '3';

export const DESTINATIONS: readonly NavDestination[] = [
  { id: 'general', label: 'General', icon: 'user' },
  { id: 'display', label: 'Display', icon: 'sliders' },
  { id: 'sound', label: 'Sound', icon: 'bell', badge: 0 },
  { id: 'calendar', label: 'Calendar', icon: 'clock', badge: 2 },
];

export const DRAWER_DESTINATIONS: readonly DrawerDestination[] = [
  { id: 'general', label: 'General', icon: 'user', section: 'You' },
  { id: 'display', label: 'Display', icon: 'sliders', section: 'Planes' },
  { id: 'sound', label: 'Sound', icon: 'bell', badge: 'New' },
  { id: 'calendar', label: 'Calendar', icon: 'clock', badge: 2 },
];

export const NEW_EVENT_SETTING = 'New event';

export const SETTING_SUGGESTIONS: readonly SearchSuggestion[] = [
  { label: 'Density', icon: 'sliders', detail: 'Display' },
  { label: 'Colour', icon: 'sparkle', detail: 'Display' },
  { label: 'Night', icon: 'moon', detail: 'Display' },
  { label: 'Spectrum', icon: 'sun', detail: 'Display' },
  { label: 'Wallpaper', icon: 'folder', detail: 'Display' },
  { label: 'Volume', icon: 'bell', detail: 'Sound' },
  { label: 'Alert sound', icon: 'bell', detail: 'Sound' },
  { label: 'Chime on the hour', icon: 'clock', detail: 'Sound' },
  { label: 'Holiday', icon: 'star', detail: 'Calendar' },
  { label: NEW_EVENT_SETTING, icon: 'plus', detail: 'Calendar' },
  { label: 'Name', icon: 'user', detail: 'General' },
  { label: 'Email', icon: 'user', detail: 'General' },
];

export const INITIAL_EVENTS: readonly CalendarEvent[] = [
  { icon: 'clock', headline: 'Review', supporting: 'Studio', time: '12:00' },
  { icon: 'star', headline: 'Tile tasting', supporting: 'With Grace', time: '16:30' },
  { icon: 'moon', headline: 'Night shift', supporting: 'Change the hue', time: '22:00' },
];
