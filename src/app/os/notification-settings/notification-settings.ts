import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefSwitch, ReliefText } from '../../../lib/relief';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-notification-settings',
  imports: [ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class NotificationSettings {
  protected readonly _preferences = inject(DesktopPreferences);
}
