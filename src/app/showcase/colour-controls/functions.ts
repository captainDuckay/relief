import { ReliefHueName } from '../../../lib/relief';

export function hueLabel(hue: ReliefHueName): string {
  return hue[0].toUpperCase() + hue.slice(1);
}
