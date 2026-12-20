import { tierFor } from '../../../lib/relief';

export function tierText(pitch: number, devicePixelRatio: number): string {
  const device = Math.round(pitch * devicePixelRatio);
  return `${tierFor(device)} tier, ${device} device px per tile`;
}
