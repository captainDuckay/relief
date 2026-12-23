import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  ReliefButton,
  ReliefDivider,
  ReliefIcon,
  ReliefIconButton,
  ReliefMediaControls,
  ReliefPopover,
  ReliefScrollArea,
  ReliefSlider,
  ReliefSwitch,
  ReliefText,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { awakeLine } from '../idle-watch/functions';
import { Bluetooth, Displays, Network, Players, Power, Sound } from '../machine/machine';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-control-centre',
  imports: [
    ReliefDivider,
    ReliefIcon,
    ReliefScrollArea,
    ReliefMediaControls,
    ReliefPopover,
    ReliefIconButton,
    ReliefSwitch,
    ReliefSlider,
    ReliefText,
    ReliefButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './control-centre.html',
  styleUrl: './control-centre.css',
})
export class ControlCentre {
  protected readonly _preferences = inject(DesktopPreferences);
  protected readonly _network = inject(Network);
  protected readonly _bluetooth = inject(Bluetooth);
  protected readonly _sound = inject(Sound);
  protected readonly _displays = inject(Displays);
  protected readonly _players = inject(Players);
  readonly #power = inject(Power);
  protected readonly _awake = computed(() => awakeLine(this.#power.keepsAwake()));
  readonly #commands = inject(DesktopCommands);

  protected _openSettings(): void {
    this.#commands.run('settings');
  }
}
