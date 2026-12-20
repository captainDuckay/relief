import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  ReliefButton,
  ReliefIconButton,
  ReliefPopover,
  ReliefSlider,
  ReliefSwitch,
  ReliefText,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-control-centre',
  imports: [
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
  readonly #commands = inject(DesktopCommands);

  protected _openSettings(): void {
    this.#commands.run('settings');
  }
}
