import { NavDestination, SegmentOption } from '../../../lib/relief';
import { Mail } from './models';

export const MAIL_DESTINATIONS: readonly NavDestination[] = [
  { id: 'inbox', label: 'Inbox', icon: 'folder', badge: 3 },
  { id: 'starred', label: 'Starred', icon: 'star' },
  { id: 'alerts', label: 'Alerts', icon: 'bell', badge: 0 },
  { id: 'trash', label: 'Trash', icon: 'trash' },
];

export const MAIL_FILTERS: readonly SegmentOption[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'flagged', label: 'Flagged' },
];

export const MAIL: readonly Mail[] = [
  {
    id: 1,
    from: 'Grace',
    subject: 'The new planes are in',
    time: '09:41',
    icon: 'user',
    unread: true,
    flagged: true,
  },
  {
    id: 2,
    from: 'Studio',
    subject: 'Pitch 4 for the kiosk?',
    time: '08:12',
    icon: 'sliders',
    unread: true,
    flagged: false,
  },
  {
    id: 3,
    from: 'Alan',
    subject: 'Re: one hue per plane',
    time: 'Mon',
    icon: 'user',
    unread: false,
    flagged: true,
  },
  {
    id: 4,
    from: 'Calendar',
    subject: 'Review at noon',
    time: 'Sun',
    icon: 'clock',
    unread: true,
    flagged: false,
  },
];
