import { Injectable, signal } from '@angular/core';
import { NotificationActed, ReliefNotification } from '../../../../lib/relief';
import { ProgramNotifications } from '../machine';

@Injectable()
export class DemoProgramNotifications extends ProgramNotifications {
  readonly #items = signal<readonly ReliefNotification[]>([]);
  readonly #opening = new Map<string, () => void>();
  #posted = 0;

  readonly items = this.#items.asReadonly();

  /** `open` is what pressing the card does. */
  post(note: Omit<ReliefNotification, 'id' | 'opens'>, open?: () => void): void {
    const id = `program-note-${this.#posted++}`;
    if (open) this.#opening.set(id, open);
    const posted = { time: 'now', ...note, id, opens: !!open };
    this.#items.update((items) => [posted, ...items]);
  }

  act({ id }: NotificationActed): void {
    this.dismiss(id);
  }

  open(notification: string): void {
    this.#opening.get(notification)?.();
    this.dismiss(notification);
  }

  dismiss(notification: string): void {
    this.#opening.delete(notification);
    this.#items.update((items) => items.filter(({ id }) => id !== notification));
  }
}
