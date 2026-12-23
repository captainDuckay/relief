import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefPreferences, ReliefPreferencesPane } from '../../../lib/relief';
import { AboutSettings } from '../about-settings/about-settings';
import { AppearanceSettings } from '../appearance-settings/appearance-settings';
import { AssistanceSettings } from '../assistance-settings/assistance-settings';
import { BluetoothSettings } from '../bluetooth-settings/bluetooth-settings';
import { ClockSettings } from '../clock-settings/clock-settings';
import { DesktopSettings } from '../desktop-settings/desktop-settings';
import { DisplaySettings } from '../display-settings/display-settings';
import { KeyboardSettings } from '../keyboard-settings/keyboard-settings';
import { NetworkSettings } from '../network-settings/network-settings';
import { NotificationSettings } from '../notification-settings/notification-settings';
import { OpenerSettings } from '../opener-settings/opener-settings';
import { PointerSettings } from '../pointer-settings/pointer-settings';
import { PowerSettings } from '../power-settings/power-settings';
import { PrinterSettings } from '../printer-settings/printer-settings';
import { SoundSettings } from '../sound-settings/sound-settings';
import { UpdateSettings } from '../update-settings/update-settings';
import { UsersSettings } from '../users-settings/users-settings';

@Component({
  selector: 'app-system-settings',
  imports: [
    AssistanceSettings,
    ReliefPreferences,
    ReliefPreferencesPane,
    NetworkSettings,
    BluetoothSettings,
    DisplaySettings,
    SoundSettings,
    NotificationSettings,
    PowerSettings,
    AppearanceSettings,
    DesktopSettings,
    KeyboardSettings,
    PointerSettings,
    PrinterSettings,
    ClockSettings,
    OpenerSettings,
    UpdateSettings,
    UsersSettings,
    AboutSettings,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-settings.html',
  styleUrl: './system-settings.css',
})
export class SystemSettings {}
