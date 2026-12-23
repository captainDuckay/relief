import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefListItem, ReliefSwitch } from '../../../lib/relief';
import { Bluetooth } from '../machine/machine';
import { BluetoothDevice } from '../machine/models';
import { deviceLine } from './functions';

@Component({
  selector: 'app-bluetooth-settings',
  imports: [ReliefSwitch, ReliefListItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bluetooth-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class BluetoothSettings {
  protected readonly _bluetooth = inject(Bluetooth);
  protected readonly _line = deviceLine;

  protected _toggle({ id, state }: BluetoothDevice): void {
    if (state === 'connected') this._bluetooth.disconnect(id);
    else if (state === 'disconnected') this._bluetooth.connect(id);
  }
}
