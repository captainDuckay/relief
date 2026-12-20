import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { drawCheckbox } from './functions';

/** A checkbox with its label drawn beside it. Works as a Signal Forms checkbox control. */
@Component({
  selector: 'label[rl-checkbox]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.css',
})
export class ReliefCheckbox implements FormCheckboxControl {
  readonly checked = model(false);
  readonly label = input('');
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);

  protected _onChange(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }

  protected readonly _bitmap = computed(() =>
    drawCheckbox({
      label: this.label(),
      checked: this.checked(),
      indeterminate: this.indeterminate(),
      pressed: this.#state.pressed(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
