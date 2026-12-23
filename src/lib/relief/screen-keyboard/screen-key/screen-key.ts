import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ReliefInteraction } from '../../core/interaction';
import { ReliefTiles } from '../../tiles/tiles';
import { KEY_GAP_TILES } from '../constants';
import { drawKey } from '../functions';
import { KeySize, ScreenKey } from '../models';

/** One key of the screen keyboard. */
@Component({
  selector: 'button[rl-screen-key]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-label]': 'key().label',
    '[attr.aria-pressed]': 'key().down ?? null',
  },
  template: '<rl-tiles [bitmap]="_bitmap()" />',
  styleUrl: './screen-key.css',
})
export class ReliefScreenKey {
  readonly key = input.required<ScreenKey>();
  readonly size = input.required<KeySize>();

  readonly #state = inject(ReliefInteraction);

  protected readonly _bitmap = computed(() => {
    const { half, height } = this.size();
    return drawKey({
      key: this.key(),
      width: this.key().halves * half - KEY_GAP_TILES,
      height,
      pressed: this.#state.pressed(),
      focusVisible: this.#state.focusVisible(),
    });
  });
}
