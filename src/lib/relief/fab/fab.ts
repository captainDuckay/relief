import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { FAB_ELEVATION } from './constants';
import { drawFab } from './functions';
import { FabSize } from './types';

/**
 * The floating action button: the one most important action on a plane.
 * It floats higher than anything else on it, and with a label it extends.
 */
@Component({
  selector: 'button[rl-fab]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label() || null',
  },
  templateUrl: './fab.html',
  styleUrl: './fab.css',
})
export class ReliefFab {
  readonly icon = input.required<IconName>();
  /** Accessible name when there is no visible text. */
  readonly label = input('');
  /** Visible text: makes it an extended FAB. */
  readonly text = input('');
  readonly size = input<FabSize>('md');

  readonly #state = inject(ReliefInteraction);

  protected readonly _elevation = computed(() => (this.#state.pressed() ? 1 : FAB_ELEVATION));

  protected readonly _bitmap = computed(() =>
    drawFab({
      icon: this.icon(),
      text: this.text(),
      size: this.size(),
      focusVisible: this.#state.focusVisible(),
    }),
  );
}
