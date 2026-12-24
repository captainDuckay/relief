import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  untracked,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { MIN_CARD_WIDTH_TILES } from './constants';
import { departedIds } from './functions';
import { ReliefNotification } from './models';
import { ReliefNotificationCard } from './notification-card/notification-card';

const MS_PER_SECOND = 1000;

/**
 * Notifications in the top corner of the screen: each a raised card with
 * an icon, a title and a line of text, the newest on top. They slide in
 * from the edge, dismiss themselves after `timeout` seconds (0 keeps them)
 * and can be closed with their close box. Announced politely to screen
 * readers.
 */
@Component({
  selector: 'section[rl-notifications]',
  imports: [ReliefNotificationCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-live': 'polite',
    '[attr.aria-label]': 'label()',
  },
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class ReliefNotifications {
  readonly items = input<readonly ReliefNotification[]>([]);
  readonly label = input('Notifications');
  /** Seconds before a notification dismisses itself; 0 keeps it. */
  readonly timeout = input(6, { transform: numberAttribute });
  readonly dismissed = output<string>();

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #timers = new Map<string, ReturnType<typeof setTimeout>>();

  protected readonly _cardWidth = computed(() => Math.max(MIN_CARD_WIDTH_TILES, this.#space()[0]));

  readonly #clearsTimers = inject(DestroyRef).onDestroy(() =>
    this.#timers.forEach((timer) => clearTimeout(timer)),
  );

  readonly #scheduling = effect(() => {
    const ids = new Set(this.items().map((note) => note.id));
    const seconds = this.timeout();
    untracked(() => this.#schedule(ids, seconds));
  });

  #schedule(ids: ReadonlySet<string>, seconds: number): void {
    for (const id of departedIds(this.#timers, ids)) {
      clearTimeout(this.#timers.get(id));
      this.#timers.delete(id);
    }
    if (!seconds) return;
    for (const id of ids) {
      if (this.#timers.has(id)) continue;
      this.#timers.set(
        id,
        setTimeout(() => this.dismissed.emit(id), seconds * MS_PER_SECOND),
      );
    }
  }
}
