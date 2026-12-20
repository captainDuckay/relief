import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import {
  ReliefContrast,
  ReliefEnvironment,
  ReliefRadioGroup,
  ReliefSlider,
  ReliefSwitch,
  ReliefText,
  ReliefTone,
} from '../../../lib/relief';
import { CONTRAST_OPTIONS, TONE_OPTIONS } from './constants';
import { tierText } from './functions';

@Component({
  selector: 'app-display-controls',
  imports: [ReliefRadioGroup, ReliefSlider, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rl-stack', style: '--rl-gap: 7' },
  templateUrl: './display-controls.html',
  styleUrl: './display-controls.css',
})
export class DisplayControls {
  readonly pitch = model.required<number>();
  readonly tone = model.required<ReliefTone>();
  readonly contrast = model.required<ReliefContrast>();
  readonly tilt = model.required<boolean>();

  readonly #env = inject(ReliefEnvironment);

  protected readonly _toneOptions = TONE_OPTIONS;
  protected readonly _contrastOptions = CONTRAST_OPTIONS;
  protected readonly _tier = computed(() => tierText(this.pitch(), this.#env.devicePixelRatio()));

  protected _setTone(value: string): void {
    this.tone.set(value as ReliefTone);
  }

  protected _setContrast(value: string): void {
    this.contrast.set(value as ReliefContrast);
  }
}
