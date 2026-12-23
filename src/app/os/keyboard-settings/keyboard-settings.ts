import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefButton, ReliefRadioGroup, ReliefSlider, ReliefText } from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { InputDevices } from '../machine/machine';
import { namedOptions } from '../system-settings/functions';
import { KeySettings } from './key-settings/key-settings';

@Component({
  selector: 'app-keyboard-settings',
  imports: [KeySettings, ReliefRadioGroup, ReliefSlider, ReliefButton, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './keyboard-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class KeyboardSettings {
  protected readonly _devices = inject(InputDevices);
  protected readonly _commands = inject(DesktopCommands);
  protected readonly _layouts = computed(() => namedOptions(this._devices.layouts()));
}
