import { BluetoothDevice } from '../machine/models';

/** What stands under a device's name. */
export function deviceLine({ state, battery }: BluetoothDevice): string {
  if (state === 'connecting') return 'Connecting…';
  if (state === 'disconnected') return 'Not connected';
  return battery === undefined ? 'Connected' : `Connected, battery ${battery}%`;
}
