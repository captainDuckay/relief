import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefRadioGroup, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { ComputerClock } from '../machine/machine';
import { zoneOption } from './functions';

@Component({
  selector: 'app-clock-settings',
  imports: [ReliefRadioGroup, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clock-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class ClockSettings {
  protected readonly _clock = inject(ComputerClock);
  protected readonly _zones = computed(() => this._clock.timeZones().map(zoneOption));
}
