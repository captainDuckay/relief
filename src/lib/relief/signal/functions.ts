import { ICON_SIZE } from '../core/constants';
import { icon } from '../core/icons';
import { Bitmap } from '../core/raster';

const SIGNAL_BARS = 4;
const BAR_PITCH = 3;
const FULL = 100;

/** How many bars a signal of `strength` percent lights; any signal at all lights one. */
export function signalBars(strength: number): number {
  const share = Math.min(1, Math.max(0, strength / FULL));
  return share ? Math.max(1, Math.round(share * SIGNAL_BARS)) : 0;
}

/** Rising bars: the ones the signal reaches are whole, the others keep only their foot. */
export function drawSignal(strength: number): Bitmap {
  const b = new Bitmap(ICON_SIZE, ICON_SIZE);
  b.blit(icon('wifi'), 0, 0);
  for (let bar = signalBars(strength); bar < SIGNAL_BARS; bar++) {
    b.fillRect(bar * BAR_PITCH, 0, BAR_PITCH, 8, 0);
  }
  return b;
}

const SIGNAL_WORDS = ['no signal', 'weak signal', 'fair signal', 'good signal', 'strong signal'];

export const signalWord = (strength: number): string => SIGNAL_WORDS[signalBars(strength)];
