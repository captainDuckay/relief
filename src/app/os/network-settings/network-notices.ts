import { Injectable, effect, inject, untracked } from '@angular/core';
import { connectedNetwork } from '../machine/functions';
import { Network } from '../machine/machine';
import { NotificationQueue } from '../notifications/notification-queue';

/** Says so when a network lets nothing through until the person has signed in on its own page. */
@Injectable()
export class NetworkNotices {
  readonly #network = inject(Network);
  readonly #notifications = inject(NotificationQueue);

  readonly #wantsSignIn = effect(() => {
    if (!this.#network.wantsSignIn()) return;
    untracked(() => {
      const name = connectedNetwork(this.#network.networks())?.name ?? 'The network';
      const signIn = { label: 'Sign In', run: () => this.#network.signIn() };
      this.#notifications.notify(name, 'It wants you to sign in first.', 'wifi', [signIn]);
    });
  });
}
