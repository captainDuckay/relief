import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefRadioGroup, ReliefSlider, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { namedOptions } from '../system-settings/functions';
import { Sound } from '../machine/machine';

@Component({
  selector: 'app-sound-settings',
  imports: [ReliefSlider, ReliefSwitch, ReliefRadioGroup, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sound-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class SoundSettings {
  protected readonly _sound = inject(Sound);
  protected readonly _outputs = computed(() => namedOptions(this._sound.outputs()));
  protected readonly _inputs = computed(() => namedOptions(this._sound.inputs()));
}
