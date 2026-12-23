import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefButton, ReliefRadioGroup, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { Power } from '../machine/machine';
import { DARK_AFTER_OPTIONS } from './constants';
import { batteryLine } from './functions';

@Component({
  selector: 'app-power-settings',
  imports: [ReliefText, ReliefRadioGroup, ReliefSwitch, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './power-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class PowerSettings {
  protected readonly _power = inject(Power);
  protected readonly _commands = inject(DesktopCommands);
  protected readonly _darkAfterOptions = DARK_AFTER_OPTIONS;
  protected readonly _battery = computed(() => {
    const battery = this._power.battery();
    return battery ? batteryLine(battery) : 'This computer has no battery.';
  });

  protected _setDarkAfter(minutes: string): void {
    this._power.darkAfter.set(Number(minutes));
  }
}
