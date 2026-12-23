import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { drawSwitch, easeOutCubic } from './functions';
import { lessMotion } from '../core/motion';

const TRAVEL_MS = 160;

/**
 * An on/off switch. The thumb travels one tile at a time: motion in Relief
 * moves along the grid, never between its lines.
 */
@Component({
  selector: 'label[rl-switch]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
  templateUrl: './switch.html',
  styleUrl: './switch.css',
})
export class ReliefSwitch implements FormCheckboxControl {
  readonly checked = model(false);
  readonly label = input('');
  /** Draw the label beside the switch. Turn off when a row already names it. */
  readonly showLabel = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);
  readonly #travel = signal(0);
  #frame = 0;
  #placed = false;

  readonly #followChecked = effect(() => {
    const target = this.checked() ? 1 : 0;
    untracked(() => this.#moveTo(target));
  });
  readonly #stopOnDestroy = inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.#frame));

  protected _onChange(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }

  #moveTo(target: number): void {
    if (this.#placed && !lessMotion()) {
      this.#animateTo(target);
      return;
    }
    this.#placed = true;
    this.#travel.set(target);
  }

  #animateTo(target: number): void {
    cancelAnimationFrame(this.#frame);
    const from = this.#travel();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / TRAVEL_MS);
      this.#travel.set(from + (target - from) * easeOutCubic(t));
      if (t < 1) this.#frame = requestAnimationFrame(step);
    };
    this.#frame = requestAnimationFrame(step);
  }

  protected readonly _bitmap = computed(() =>
    drawSwitch({
      label: this.showLabel() ? this.label() : '',
      travel: this.#travel(),
      pressed: this.#state.pressed(),
      focusVisible: this.#state.focusVisible(),
      disabled: this.disabled(),
    }),
  );
}
