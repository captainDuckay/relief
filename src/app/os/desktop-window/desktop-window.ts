import {
  ChangeDetectionStrategy,
  Component,
  afterRenderEffect,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { ReliefWindow, ReliefWindowManager } from '../../../lib/relief';
import { fittedFrame } from '../apps/functions';
import { AppDefinition } from '../apps/models';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';

@Component({
  selector: 'app-desktop-window',
  imports: [ReliefWindow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(focusin)': '_raise()', '(pointerdown)': '_raise()' },
  templateUrl: './desktop-window.html',
  styleUrl: './desktop-window.css',
})
export class DesktopWindow {
  readonly app = input.required<AppDefinition>();

  readonly #session = inject(DesktopSession);
  readonly #notifications = inject(NotificationQueue);
  readonly #manager = inject(ReliefWindowManager);
  private readonly window = viewChild.required(ReliefWindow);

  protected readonly _frame = computed(() =>
    fittedFrame(this.app().frame, this.#manager.size()),
  );

  readonly #focusWhenAsked = afterRenderEffect(() => {
    if (this.#session.focusRequest()?.app === this.app().id)
      this.window().focus();
  });

  protected _raise(): void {
    this.#session.raise(this.app().id);
  }

  protected _close(): void {
    this.#session.close(this.app().id);
  }

  protected _minimize(): void {
    this.#session.minimize(this.app().id);
    this.#notifications.notify(
      'Minimized',
      'Click its icon in the dock to bring it back.',
      'minus',
    );
  }
}
