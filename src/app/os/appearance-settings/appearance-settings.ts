import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  ReliefHueName,
  ReliefRadioGroup,
  ReliefSegmented,
  ReliefSlider,
  ReliefTone,
} from '../../../lib/relief';
import {
  DENSITY_OPTIONS,
  HUE_OPTIONS,
  TONE_OPTIONS,
} from '../preferences/constants';
import { DesktopPreferences } from '../preferences/desktop-preferences';
import { Density } from '../preferences/types';

@Component({
  selector: 'app-appearance-settings',
  imports: [ReliefRadioGroup, ReliefSegmented, ReliefSlider],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appearance-settings.html',
  styleUrl: './appearance-settings.css',
})
export class AppearanceSettings {
  protected readonly _preferences = inject(DesktopPreferences);
  protected readonly _tones = TONE_OPTIONS;
  protected readonly _densities = DENSITY_OPTIONS;
  protected readonly _hues = HUE_OPTIONS;

  protected _setTone(tone: string): void {
    this._preferences.setTone(tone as ReliefTone);
  }

  protected _setDensity(density: string): void {
    this._preferences.density.set(density as Density);
  }

  protected _setHue(hue: string): void {
    this._preferences.hue.set(hue as ReliefHueName);
  }
}
