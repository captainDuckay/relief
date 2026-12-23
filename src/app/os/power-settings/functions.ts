import { durationText } from '../machine/functions';
import { Battery } from '../machine/models';

export function batteryLine({ level, charging, minutesLeft }: Battery): string {
  if (charging) return `${level}% and charging.`;
  return minutesLeft === null ? `${level}%.` : `${level}%, ${durationText(minutesLeft)} left.`;
}
