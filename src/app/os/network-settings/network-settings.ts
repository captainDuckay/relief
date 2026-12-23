import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ReliefButton, ReliefListItem, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { connectedNetwork } from '../machine/functions';
import { Network } from '../machine/machine';
import { WirelessNetwork } from '../machine/models';
import { networkLine, vpnLabel } from './functions';
import { HiddenNetworkDialog } from './hidden-network-dialog/hidden-network-dialog';

@Component({
  selector: 'app-network-settings',
  imports: [HiddenNetworkDialog, ReliefSwitch, ReliefText, ReliefListItem, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './network-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class NetworkSettings {
  protected readonly _network = inject(Network);
  protected readonly _joined = computed(() => connectedNetwork(this._network.networks()));
  protected readonly _line = networkLine;
  protected readonly _askingName = signal(false);
  protected readonly _vpns = computed(() =>
    this._network
      .vpns()
      .map((vpn) => ({ id: vpn.id, label: vpnLabel(vpn), on: vpn.state !== 'disconnected' })),
  );

  protected _join({ id, state }: WirelessNetwork): void {
    if (state === 'disconnected') this._network.join(id);
  }
}
