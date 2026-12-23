import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefRadioGroup, ReliefText } from '../../../lib/relief';
import { PATTERN_OPTIONS } from '../preferences/constants';
import { DesktopPreferences } from '../preferences/desktop-preferences';
import { WallpaperPattern } from '../preferences/types';

@Component({
  selector: 'app-desktop-settings',
  imports: [ReliefRadioGroup, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class DesktopSettings {
  protected readonly _preferences = inject(DesktopPreferences);
  protected readonly _patterns = PATTERN_OPTIONS;

  protected _setPattern(pattern: string): void {
    this._preferences.pattern.set(pattern as WallpaperPattern);
  }
}
