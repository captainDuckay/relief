import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { ReliefHueName, ReliefTone } from '../../../lib/relief';
import { DEFAULT_PATTERN, DENSITY_PITCH } from './constants';
import { contrastFor, defaultDensity } from './functions';
import { Density, WallpaperPattern } from './types';

const dayTone: ReliefTone = 'deep';

@Injectable()
export class DesktopPreferences {
  readonly #lastDayTone = signal<ReliefTone>(dayTone);

  readonly tone = signal<ReliefTone>(dayTone);
  readonly density = signal<Density>(
    defaultDensity(inject(DOCUMENT).defaultView?.innerWidth ?? Infinity),
  );
  readonly brightness = signal(100);
  readonly volume = signal(60);
  readonly wifi = signal(true);
  readonly quiet = signal(false);
  readonly pattern = signal<WallpaperPattern>(DEFAULT_PATTERN);
  readonly hue = signal<ReliefHueName>('violet');

  readonly night = computed(() => this.tone() === 'night');
  readonly pitch = computed(() => DENSITY_PITCH[this.density()]);
  readonly contrast = computed(() => contrastFor(this.brightness()));

  setTone(tone: ReliefTone): void {
    if (tone !== 'night') this.#lastDayTone.set(tone);
    this.tone.set(tone);
  }

  setNight(on: boolean): void {
    this.setTone(on ? 'night' : this.#lastDayTone());
  }
}
