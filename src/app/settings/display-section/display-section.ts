import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import {
  ReliefButton,
  ReliefCard,
  ReliefCarousel,
  ReliefDivider,
  ReliefHueName,
  ReliefSegmented,
  ReliefSwitch,
  ReliefText,
} from '../../../lib/relief';
import { WALLPAPERS } from '../../constants';
import { SettingLabel } from '../setting-label/setting-label';
import { SettingRow } from '../setting-row/setting-row';
import { DENSITY_OPTIONS, HUE_OPTIONS } from './constants';

@Component({
  selector: 'app-display-section',
  imports: [
    ReliefButton,
    ReliefCard,
    ReliefCarousel,
    ReliefDivider,
    ReliefSegmented,
    ReliefSwitch,
    ReliefText,
    SettingLabel,
    SettingRow,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './display-section.html',
  styleUrl: './display-section.css',
})
export class DisplaySection {
  readonly density = model.required<string>();
  readonly hue = model.required<ReliefHueName>();
  readonly night = model.required<boolean>();
  readonly spectrum = model.required<boolean>();
  readonly wallpaper = model.required<string>();

  protected readonly _densityOptions = DENSITY_OPTIONS;
  protected readonly _hueOptions = HUE_OPTIONS;
  protected readonly _wallpapers = WALLPAPERS;

  protected _setHue(value: string): void {
    this.hue.set(value as ReliefHueName);
  }
}
