import { DOCUMENT, DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  ReliefHueName,
  ReliefTone,
  askForLessMotion,
  askForMoreContrast,
} from '../../../lib/relief';
import { Assistance, Displays, ProgramLook } from '../machine/machine';
import { DEFAULT_PATTERN, DENSITY_PITCH } from './constants';
import { accentColour, contrastFor, defaultDensity } from './functions';
import { Density, WallpaperPattern } from './types';

const dayTone: ReliefTone = 'deep';

@Injectable()
export class DesktopPreferences {
  readonly #assistance = inject(Assistance);
  readonly #lastDayTone = signal<ReliefTone>(dayTone);

  readonly tone = signal<ReliefTone>(dayTone);
  readonly density = signal<Density>(
    defaultDensity(inject(DOCUMENT).defaultView?.innerWidth ?? Infinity),
  );
  readonly brightness = inject(Displays).brightness;
  readonly quiet = signal(false);
  readonly pattern = signal<WallpaperPattern>(DEFAULT_PATTERN);
  readonly hue = signal<ReliefHueName>('violet');

  readonly night = computed(() => this.tone() === 'night');
  readonly pitch = computed(() => DENSITY_PITCH[this.density()]);
  readonly moreContrast = this.#assistance.moreContrast;
  readonly contrast = computed(() =>
    this.moreContrast() ? 'high' : contrastFor(this.brightness()),
  );

  readonly #helpsSeeing = effect(() => {
    askForMoreContrast(this.moreContrast());
    askForLessMotion(this.#assistance.lessMotion());
  });
  readonly #look = inject(ProgramLook);
  readonly #programsFollow = effect(() =>
    this.#look.follow({
      dark: this.night(),
      accent: accentColour(this.hue()),
      moreContrast: this.moreContrast(),
      lessMotion: this.#assistance.lessMotion(),
    }),
  );
  readonly #leavesNothingBehind = inject(DestroyRef).onDestroy(() => {
    askForMoreContrast(false);
    askForLessMotion(false);
  });

  setTone(tone: ReliefTone): void {
    if (tone !== 'night') this.#lastDayTone.set(tone);
    this.tone.set(tone);
  }

  setNight(on: boolean): void {
    this.setTone(on ? 'night' : this.#lastDayTone());
  }
}
