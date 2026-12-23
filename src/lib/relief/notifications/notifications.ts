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
import { leavingAfter } from './functions';
import { NotificationActed, ReliefNotification } from './models';
import { ReliefNotificationCard } from './notification-card/notification-card';

const MS_PER_SECOND = 1000;

/**
 * Notifications in the top corner of the screen: each a raised card with
 * an icon, a title and a line of text, the newest on top. They slide in
 * from the edge, dismiss themselves after `timeout` seconds (0 keeps them)
 * and can be closed with their close box. An urgent one stays until it is
 * closed, and one with its own `seconds` leaves after those; one that comes in
 * new words starts over. With `actions` a card has buttons, and `acted` tells which one was
 * pressed; a card that `opens` can be pressed itself. Announced politely to screen readers, urgent ones at once.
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
  readonly acted = output<NotificationActed>();
  /** The id of the notification whose card was pressed. */
  readonly opened = output<string>();

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #timers = new Map<ReliefNotification, ReturnType<typeof setTimeout>>();

  protected readonly _cardWidth = computed(() => Math.max(MIN_CARD_WIDTH_TILES, this.#space()[0]));

  readonly #clearsTimers = inject(DestroyRef).onDestroy(() =>
    this.#timers.forEach((timer) => clearTimeout(timer)),
  );

  readonly #scheduling = effect(() => {
    const leaving = leavingAfter(this.items(), this.timeout());
    untracked(() => this.#schedule(leaving));
  });

  #schedule(leaving: ReadonlyMap<ReliefNotification, number>): void {
    for (const [note, timer] of this.#timers) {
      if (leaving.has(note)) continue;
      clearTimeout(timer);
      this.#timers.delete(note);
    }
    for (const [note, seconds] of leaving) {
      if (this.#timers.has(note)) continue;
      const leave = () => this.dismissed.emit(note.id);
      this.#timers.set(note, setTimeout(leave, seconds * MS_PER_SECOND));
    }
  }
}
