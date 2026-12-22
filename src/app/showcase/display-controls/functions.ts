import { tileGeometry } from '../../../lib/relief';

export function tierText(pitch: number, devicePixelRatio: number): string {
  const { device, tier } = tileGeometry(pitch, devicePixelRatio);
  return `${tier} tier, ${device} device px per tile`;
}
