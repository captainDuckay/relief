import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawRadioOption } from '../functions';
import { RadioOption } from '../models';

/** One choice of a radio group: a native radio inside its label, drawn as tiles. */
@Component({
  selector: 'label[rl-radio-option]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerdown)': '_pressed.set(true)',
    '(pointerup)': '_pressed.set(false)',
  },
  templateUrl: './radio-option.html',
  styleUrl: './radio-option.css',
})
export class ReliefRadioOption {
  readonly option = input.required<RadioOption>();
  /** The name shared by every radio of the group. */
  readonly name = input.required<string>();
  readonly checked = input(false);
  readonly disabled = input(false);
  /** The user chose this option. */
  readonly selected = output();

  protected readonly _pressed = signal(false);
  protected readonly _focusVisible = signal(false);

  protected _onFocus(event: FocusEvent): void {
    this._focusVisible.set((event.target as HTMLElement).matches(':focus-visible'));
  }

  protected readonly _bitmap = computed(() =>
    drawRadioOption({
      label: this.option().label,
      checked: this.checked(),
      pressed: this._pressed(),
      focusVisible: this._focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
