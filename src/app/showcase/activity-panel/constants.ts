import { TabItem } from '../../../lib/relief';
import { ActivityPeriod } from './types';

export const ACTIVITY_TABS: readonly TabItem[] = [
  { id: 'today', label: 'Today', icon: 'sun' },
  { id: 'week', label: 'Week' },
  { id: 'year', label: 'Year' },
];

export const METER_LABELS: readonly string[] = ['Focus', 'Rest', 'Play'];

export const ACTIVITY_LEVELS: Readonly<Record<ActivityPeriod, readonly number[]>> = {
  today: [0.72, 0.35, 0.9],
  week: [0.48, 0.81, 0.22],
  year: [0.95, 0.6, 0.66],
};
