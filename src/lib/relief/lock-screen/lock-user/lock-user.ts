import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ReliefInteraction } from '../../core/interaction';
import { ReliefTiles } from '../../tiles/tiles';
import { userTileBitmap } from '../functions';
import { LockScreenUser } from '../models';

/** A person on the lock screen's list: press to sign in as them. */
@Component({
  selector: 'button[rl-lock-user]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { type: 'button' },
  templateUrl: './lock-user.html',
  styleUrl: './lock-user.css',
})
export class ReliefLockUser {
  readonly user = input.required<LockScreenUser>();

  readonly #state = inject(ReliefInteraction);

  protected readonly _bitmap = computed(() => {
    const user = this.user();
    return userTileBitmap(user.name, user.avatar ?? 'user', {
      pressed: this.#state.pressed(),
      focused: this.#state.focusVisible(),
    });
  });
}
