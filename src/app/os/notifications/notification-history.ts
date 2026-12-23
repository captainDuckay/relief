import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { ReliefNotification } from '../../../lib/relief';
import { DesktopPreferences } from '../preferences/desktop-preferences';
import { HISTORY_LIMIT } from './constants';
import { withDismissed, withPosted } from './functions';
import { NotificationQueue } from './notification-queue';

/** What was posted, to read later: also what nobody saw because they were not to be disturbed. */
@Injectable()
export class NotificationHistory {
  readonly #queue = inject(NotificationQueue);
  readonly #preferences = inject(DesktopPreferences);
  readonly #items = signal<readonly ReliefNotification[]>([]);
  readonly #unread = signal(false);
  /** Posted and already in the history, or taken out of it. */
  #known: ReadonlySet<string> = new Set();

  readonly items = this.#items.asReadonly();
  /** Something came since the history was last looked at. */
  readonly unread = this.#unread.asReadonly();

  readonly #remembering = effect(() => {
    const posted = this.#queue.items();
    const quiet = this.#preferences.quiet();
    untracked(() => {
      this.#remember(posted);
      if (!quiet) return;
      for (const { id, urgent } of posted) if (!urgent) this.#queue.dismiss(id);
    });
  });

  markRead(): void {
    this.#unread.set(false);
  }

  remove(id: string): void {
    this.#items.update((items) => withDismissed(items, id));
  }

  clear(): void {
    this.#items.set([]);
  }

  #remember(posted: readonly ReliefNotification[]): void {
    const known = this.#known;
    const isNew = (id: string) => !known.has(id);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.#items.update((items) => withPosted(items, posted, isNew, time, HISTORY_LIMIT));
    if (posted.some(({ id }) => isNew(id))) this.#unread.set(true);
    this.#known = new Set(posted.map(({ id }) => id));
  }
}
