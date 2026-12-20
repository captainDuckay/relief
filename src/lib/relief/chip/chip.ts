import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { drawChip } from './functions';

/** A compact filter chip. Selecting it fills it and adds a tick. */
@Component({
  selector: 'button[rl-chip]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
    '[attr.disabled]': 'disabled() ? "" : null',
    '(click)': '_toggle()',
  },
  templateUrl: './chip.html',
  styleUrl: './chip.css',
})
export class ReliefChip {
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  readonly selected = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);

  protected _toggle(): void {
    if (!this.disabled()) this.selected.update((selected) => !selected);
  }

  protected readonly _bitmap = computed(() =>
    drawChip({
      label: this.label(),
      icon: this.icon(),
      selected: this.selected(),
      pressed: this.#state.pressed(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
