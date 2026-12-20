import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { ReliefDivider, ReliefRadioGroup, ReliefSlider, ReliefSwitch } from '../../../lib/relief';
import { SettingRow } from '../setting-row/setting-row';
import { ALERT_OPTIONS } from './constants';

@Component({
  selector: 'section[app-sound-section]',
  imports: [ReliefDivider, ReliefRadioGroup, ReliefSlider, ReliefSwitch, SettingRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-label': 'Sound' },
  templateUrl: './sound-section.html',
  styleUrl: './sound-section.css',
})
export class SoundSection {
  readonly volume = model.required<number>();
  readonly alert = model.required<string>();
  readonly chime = model.required<boolean>();

  protected readonly _alertOptions = ALERT_OPTIONS;
}
