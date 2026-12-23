import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  ReliefButton,
  ReliefDatePicker,
  ReliefMenuBarButton,
  ReliefNotificationList,
  ReliefPopover,
  ReliefScrollArea,
  ReliefText,
} from '../../../lib/relief';
import { NotificationHistory } from '../notifications/notification-history';

const CLOCK_TICK_MS = 15_000;

/** The clock in the menu bar, with the month and the notifications that came beneath it. */
@Component({
  selector: 'app-clock-centre',
  imports: [
    ReliefPopover,
    ReliefMenuBarButton,
    ReliefDatePicker,
    ReliefNotificationList,
    ReliefScrollArea,
    ReliefText,
    ReliefButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clock-centre.html',
  styleUrl: './clock-centre.css',
})
export class ClockCentre {
  protected readonly _history = inject(NotificationHistory);
  protected readonly _open = signal(false);

  readonly #now = signal(new Date());
  protected readonly _time = computed(() =>
    this.#now().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  protected readonly _name = computed(() =>
    this._history.unread() ? `${this._time()}, new notifications` : this._time(),
  );

  readonly #ticking = (() => {
    const timer = setInterval(() => this.#now.set(new Date()), CLOCK_TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    return timer;
  })();

  /** What comes while the list is open has been seen. */
  readonly #reading = effect(() => {
    if (this._open() && this._history.unread()) this._history.markRead();
  });
}
