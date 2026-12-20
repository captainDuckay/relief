import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefRadioGroup } from '../../../lib/relief';
import { PATTERN_OPTIONS } from '../preferences/constants';
import { DesktopPreferences } from '../preferences/desktop-preferences';
import { WallpaperPattern } from '../preferences/types';

@Component({
  selector: 'app-desktop-settings',
  imports: [ReliefRadioGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-settings.html',
  styleUrl: './desktop-settings.css',
})
export class DesktopSettings {
  protected readonly _preferences = inject(DesktopPreferences);
  protected readonly _patterns = PATTERN_OPTIONS;

  protected _setPattern(pattern: string): void {
    this._preferences.pattern.set(pattern as WallpaperPattern);
  }
}
