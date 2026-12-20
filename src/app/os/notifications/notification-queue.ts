import { Injectable, signal } from '@angular/core';
import { IconName, ReliefNotification } from '../../../lib/relief';
import { NOTIFICATION_LIMIT, WELCOME_NOTIFICATION } from './constants';
import { withDismissed, withQueued } from './functions';

@Injectable()
export class NotificationQueue {
  readonly #items = signal<readonly ReliefNotification[]>([
    WELCOME_NOTIFICATION,
  ]);
  #posted = 0;

  readonly items = this.#items.asReadonly();

  notify(title: string, body: string, icon: IconName): void {
    const note = {
      id: `note-${this.#posted++}`,
      title,
      body,
      icon,
      time: 'now',
    };
    this.#items.update((queue) => withQueued(queue, note, NOTIFICATION_LIMIT));
  }

  dismiss(id: string): void {
    this.#items.update((queue) => withDismissed(queue, id));
  }
}
