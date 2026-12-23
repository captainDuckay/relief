import { Injectable, computed, inject, signal } from '@angular/core';
import { IconName, NotificationActed, ReliefNotification } from '../../../lib/relief';
import { ProgramNotifications } from '../machine/machine';
import { NOTIFICATION_LIMIT, WELCOME_NOTIFICATION } from './constants';
import { NoteAction } from './models';
import { withDismissed, withQueued } from './functions';

@Injectable()
export class NotificationQueue {
  readonly #items = signal<readonly ReliefNotification[]>([WELCOME_NOTIFICATION]);
  #posted = 0;

  readonly #programs = inject(ProgramNotifications);
  readonly items = computed(() => [...this.#programs.items(), ...this.#items()]);

  readonly #doing = new Map<string, readonly NoteAction[]>();

  /** `actions` are its buttons; pressing one does what it says and takes the notification away. */
  notify(title: string, body: string, icon: IconName, actions: readonly NoteAction[] = []): void {
    const id = `note-${this.#posted++}`;
    if (actions.length) this.#doing.set(id, actions);
    const note = {
      id,
      title,
      body,
      icon,
      time: 'now',
      actions: actions.map(({ label }) => ({ id: label, label })),
    };
    this.#items.update((queue) => withQueued(queue, note, NOTIFICATION_LIMIT));
  }

  act(acted: NotificationActed): void {
    const actions = this.#doing.get(acted.id);
    if (!actions) return this.#programs.act(acted);
    actions.find(({ label }) => label === acted.action)?.run();
    this.dismiss(acted.id);
  }

  open(id: string): void {
    this.#programs.open(id);
  }

  dismiss(id: string): void {
    this.#programs.dismiss(id);
    this.#doing.delete(id);
    this.#items.update((queue) => withDismissed(queue, id));
  }
}
