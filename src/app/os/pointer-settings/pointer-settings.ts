import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefSlider, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { InputDevices } from '../machine/machine';

@Component({
  selector: 'app-pointer-settings',
  imports: [ReliefSlider, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pointer-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class PointerSettings {
  protected readonly _devices = inject(InputDevices);
}
