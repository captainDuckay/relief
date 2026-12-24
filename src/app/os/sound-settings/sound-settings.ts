import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefSlider, ReliefSwitch } from '../../../lib/relief';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-sound-settings',
  imports: [ReliefSlider, ReliefSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sound-settings.html',
  styleUrl: './sound-settings.css',
})
export class SoundSettings {
  protected readonly _preferences = inject(DesktopPreferences);
}
