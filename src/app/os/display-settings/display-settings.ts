import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  ReliefButton,
  ReliefDisplayMap,
  ReliefRadioGroup,
  ReliefSlider,
  ReliefText,
} from '../../../lib/relief';
import { Displays } from '../machine/machine';
import { DisplayMode } from '../machine/models';
import { DisplayRotation, NightColoursWhen } from '../machine/types';
import { NIGHT_COLOURS_OPTIONS, ROTATION_OPTIONS } from './constants';
import {
  displayLine,
  refreshRateOptions,
  resolutionOptions,
  scaleOptions,
  withMenuBarOn,
} from './functions';
import { KeepDisplay } from './keep-display/keep-display';

@Component({
  selector: 'app-display-settings',
  imports: [
    KeepDisplay,
    ReliefRadioGroup,
    ReliefDisplayMap,
    ReliefSlider,
    ReliefText,
    ReliefButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './display-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class DisplaySettings {
  protected readonly _displays = inject(Displays);
  protected readonly _selected = linkedSignal(() => this._displays.places()[0]?.id ?? '');
  protected readonly _chosen = computed(() =>
    this._displays.places().find(({ id }) => id === this._selected()),
  );
  protected readonly _line = displayLine;

  protected readonly _settings = computed(() => {
    const settings = this._displays.settings().find(({ id }) => id === this._selected());
    if (!settings) return null;
    return {
      ...settings,
      resolutionOptions: resolutionOptions(settings.resolutions),
      scaleOptions: scaleOptions(settings.scales),
      refreshRateOptions: refreshRateOptions(settings.refreshRates),
    };
  });
  protected readonly _rotationOptions = ROTATION_OPTIONS;
  protected readonly _nightOptions = NIGHT_COLOURS_OPTIONS;
  protected readonly _asking = signal(false);
  /** How the display was shown when somebody last said that they could see it. */
  #before: { readonly display: string; readonly mode: DisplayMode } | null = null;

  protected _moveMenuBar(display: string): void {
    this._displays.places.update((places) => withMenuBarOn(places, display));
  }

  protected _change(mode: Partial<DisplayMode>): void {
    const settings = this._settings();
    if (!settings) return;
    this.#before ??= { display: settings.id, mode: settings.mode };
    this._displays.change(settings.id, mode);
    this._asking.set(true);
  }

  protected _setScale(scale: string): void {
    this._change({ scale: Number(scale) });
  }

  protected _setRefreshRate(rate: string): void {
    this._change({ refreshRate: Number(rate) });
  }

  protected _setRotation(degrees: string): void {
    this._change({ rotation: Number(degrees) as DisplayRotation });
  }

  protected _keep(): void {
    this.#before = null;
  }

  protected _undo(): void {
    if (this.#before) this._displays.change(this.#before.display, this.#before.mode);
    this.#before = null;
  }

  protected _setNightColours(when: string): void {
    this._displays.nightColours.update((colours) => ({
      ...colours,
      when: when as NightColoursWhen,
    }));
  }

  protected _setWarmth(warmth: number): void {
    this._displays.nightColours.update((colours) => ({ ...colours, warmth }));
  }
}
