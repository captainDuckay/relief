import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefSwitch, ReliefText } from '../../../lib/relief';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-network-settings',
  imports: [ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './network-settings.html',
  styleUrl: './network-settings.css',
})
export class NetworkSettings {
  protected readonly _preferences = inject(DesktopPreferences);
}
