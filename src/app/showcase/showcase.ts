import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import {
  ReliefCard,
  ReliefCarousel,
  ReliefContrast,
  ReliefCursor,
  ReliefDivider,
  ReliefHueName,
  ReliefSnackbar,
  ReliefSurface,
  ReliefText,
  ReliefTone,
} from '../../lib/relief';
import { WALLPAPERS } from '../constants';
import { ActivityPanel } from './activity-panel/activity-panel';
import { AlarmPanel } from './alarm-panel/alarm-panel';
import { ColourControls } from './colour-controls/colour-controls';
import { DisplayControls } from './display-controls/display-controls';
import { heroPitchFor, startingPitch, windowToneFor } from './functions';
import { Hero } from './hero/hero';
import { Inbox } from './inbox/inbox';
import { Menubar } from './menubar/menubar';
import { NotePanel } from './note-panel/note-panel';
import { PaintPanel } from './paint-panel/paint-panel';
import { ProfileForm } from './profile-form/profile-form';
import { SaveProfileDialog } from './save-profile-dialog/save-profile-dialog';
import { ShowcaseWindow } from './showcase-window/showcase-window';
import { TypeSpecimen } from './type-specimen/type-specimen';

@Component({
  selector: 'app-showcase',
  imports: [
    ActivityPanel,
    AlarmPanel,
    ColourControls,
    DisplayControls,
    Hero,
    Inbox,
    Menubar,
    NotePanel,
    PaintPanel,
    ProfileForm,
    ReliefCard,
    ReliefCarousel,
    ReliefCursor,
    ReliefDivider,
    ReliefSnackbar,
    ReliefSurface,
    ReliefText,
    SaveProfileDialog,
    ShowcaseWindow,
    TypeSpecimen,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './showcase.html',
  styleUrl: './showcase.css',
})
export class Showcase {
  readonly initialPitch = input(3, { transform: numberAttribute });

  readonly #viewportWidth = typeof window === 'undefined' ? Infinity : window.innerWidth;

  protected readonly _pitch = linkedSignal(() =>
    startingPitch(this.initialPitch(), this.#viewportWidth),
  );
  protected readonly _hue = signal<ReliefHueName>('violet');
  protected readonly _tone = signal<ReliefTone>('deep');
  protected readonly _contrast = signal<ReliefContrast>('standard');
  protected readonly _spectrum = signal(false);
  protected readonly _tilt = signal(true);

  protected readonly _windowTone = computed(() => windowToneFor(this._tone()));
  protected readonly _heroPitch = computed(() => heroPitchFor(this._pitch()));

  protected readonly _gallery = WALLPAPERS;
  protected readonly _confirmOpen = signal(false);
  protected readonly _savedOpen = signal(false);

  protected _confirmSave(): void {
    this._confirmOpen.set(false);
    this._savedOpen.set(true);
  }
}
