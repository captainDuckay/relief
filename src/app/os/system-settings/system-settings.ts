import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefPreferences, ReliefPreferencesPane } from '../../../lib/relief';
import { AppearanceSettings } from '../appearance-settings/appearance-settings';
import { DesktopSettings } from '../desktop-settings/desktop-settings';
import { NetworkSettings } from '../network-settings/network-settings';
import { SoundSettings } from '../sound-settings/sound-settings';
import { UsersSettings } from '../users-settings/users-settings';

@Component({
  selector: 'app-system-settings',
  imports: [
    ReliefPreferences,
    ReliefPreferencesPane,
    AppearanceSettings,
    DesktopSettings,
    NetworkSettings,
    SoundSettings,
    UsersSettings,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-settings.html',
  styleUrl: './system-settings.css',
})
export class SystemSettings {}
