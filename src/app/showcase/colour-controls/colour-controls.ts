import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { ReliefChip, ReliefHueName, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { HUE_CHOICES } from './constants';
import { hueLabel } from './functions';

@Component({
  selector: 'app-colour-controls',
  imports: [ReliefChip, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rl-stack', style: '--rl-gap: 7' },
  templateUrl: './colour-controls.html',
  styleUrl: './colour-controls.css',
})
export class ColourControls {
  readonly hue = model.required<ReliefHueName>();
  readonly spectrum = model.required<boolean>();

  protected readonly _hueChoices = HUE_CHOICES;
  protected readonly _hueLabel = hueLabel;
}
