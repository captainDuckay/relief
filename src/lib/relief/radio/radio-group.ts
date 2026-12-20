import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  model,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { RadioOption } from './models';
import { ReliefRadioOption } from './radio-option/radio-option';
import { RadioOrientation } from './types';

let nextGroupId = 0;

/** A set of mutually exclusive choices. Arrow keys move between them. */
@Component({
  selector: 'rl-radio-group',
  imports: [ReliefRadioOption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'radiogroup',
    '[attr.aria-label]': 'label() || null',
    '[attr.data-orientation]': 'orientation()',
  },
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.css',
})
export class ReliefRadioGroup implements FormValueControl<string> {
  readonly value = model('');
  readonly options = input<readonly RadioOption[]>([]);
  /** Accessible name for the group. */
  readonly label = input('');
  readonly orientation = input<RadioOrientation>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly _groupName = `rl-radio-${nextGroupId++}`;
}
