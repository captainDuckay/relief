import { ACTIVITY_LEVELS, METER_LABELS } from './constants';
import { ActivityMeter } from './models';
import { ActivityPeriod } from './types';

export function activityMeters(period: string): ActivityMeter[] {
  const levels = ACTIVITY_LEVELS[period as ActivityPeriod] ?? ACTIVITY_LEVELS.today;
  return METER_LABELS.map((label, i) => ({ label, value: levels[i] }));
}
