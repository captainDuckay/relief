import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { HANDLE_WIDTH, VALUE_BAND } from './constants';
import { drawSlider, nativeRangeInsets, valueRatio } from './functions';

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;

/**
 * A continuous or stepped value. The handle is a standing bar with a clear
 * gap either side; the filled track behind it is solid, the rest is dotted.
 */
@Component({
  selector: 'rl-slider',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--rl-slider-inset.%]': '_insets().side',
    '[style.--rl-slider-top.%]': '_insets().top',
    '[style.--rl-slider-handle-width]': '_handleWidth',
    '[style.--rl-slider-value-band]': '_valueBand',
  },
  templateUrl: './slider.html',
  styleUrl: './slider.css',
})
export class ReliefSlider implements FormValueControl<number> {
  readonly value = model(0);
  readonly min = input<number | undefined>(DEFAULT_MIN);
  readonly max = input<number | undefined>(DEFAULT_MAX);
  readonly step = input(1, { transform: numberAttribute });
  /** Track length in tiles. */
  readonly length = input(120, { transform: numberAttribute });
  readonly label = input('');
  /** Show the value above the handle while it is being used. */
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly unit = input('');
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);

  protected readonly _handleWidth = HANDLE_WIDTH;
  protected readonly _valueBand = VALUE_BAND;
  protected readonly _min = computed(() => this.min() ?? DEFAULT_MIN);
  protected readonly _max = computed(() => this.max() ?? DEFAULT_MAX);
  protected readonly _valueText = computed(() => `${this.value()}${this.unit()}`);
  protected readonly _insets = computed(() => nativeRangeInsets(this.length()));

  protected _onInput(event: Event): void {
    this.value.set(Number((event.target as HTMLInputElement).value));
  }

  protected readonly _bitmap = computed(() =>
    drawSlider({
      length: this.length(),
      ratio: valueRatio(this.value(), this._min(), this._max()),
      valueText: this._valueText(),
      showValue: this.showValue(),
      pressed: this.#state.pressed(),
      hovered: this.#state.hovered(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
