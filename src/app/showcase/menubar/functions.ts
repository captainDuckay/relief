import { MenuItem } from '../../../lib/relief';
import { TILT_ITEM_VALUE, VIEW_PITCHES } from './constants';

export function viewMenu(pitch: number, tilt: boolean): MenuItem[] {
  return [
    ...VIEW_PITCHES.map((view) => ({
      value: `${view.pitch}`,
      label: view.label,
      checked: pitch === view.pitch,
    })),
    { divider: true },
    { value: TILT_ITEM_VALUE, label: 'Tilt the hero', checked: tilt },
  ];
}

export function clockText(now: Date): string {
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
