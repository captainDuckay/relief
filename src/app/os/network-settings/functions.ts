import { signalWord } from '../../../lib/relief';
import { VpnConnection, WirelessNetwork } from '../machine/models';

/** What stands under a network's name. */
export function networkLine({ state, strength }: WirelessNetwork): string {
  if (state === 'connected') return 'Connected';
  if (state === 'connecting') return 'Joining…';
  const word = signalWord(strength);
  return word[0].toUpperCase() + word.slice(1);
}

export const vpnLabel = ({ name, state }: VpnConnection): string =>
  state === 'connecting' ? `${name}, connecting…` : name;
