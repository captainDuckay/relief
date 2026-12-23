import { Injectable, computed, inject, signal } from '@angular/core';
import { withState } from '../functions';
import { Bluetooth } from '../machine';
import { DEMO_DEVICES } from './constants';
import { DemoRequests } from './demo-requests';
import { aMoment } from './functions';

const PAIRING_CODE = '482913';

@Injectable()
export class DemoBluetooth extends Bluetooth {
  readonly #requests = inject(DemoRequests);
  readonly #devices = signal(DEMO_DEVICES);
  readonly #paired = new Set(['mouse', 'keys']);

  readonly on = signal(true);
  readonly devices = computed(() => (this.on() ? this.#devices() : []));

  async connect(device: string): Promise<void> {
    this.#devices.update((devices) => withState(devices, device, 'connecting'));
    await aMoment();
    const known = this.#paired.has(device) || (await this.#pair(device));
    if (known) this.#paired.add(device);
    this.#devices.update((devices) =>
      withState(devices, device, known ? 'connected' : 'disconnected'),
    );
  }

  disconnect(device: string): void {
    this.#devices.update((devices) => withState(devices, device, 'disconnected'));
  }

  #pair(id: string): Promise<boolean> {
    const device = DEMO_DEVICES.find((known) => known.id === id)?.name ?? id;
    return this.#requests.askPairing({ device, code: PAIRING_CODE, mode: 'compare' });
  }
}
