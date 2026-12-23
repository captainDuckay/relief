import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ReliefWindow, ReliefWindowManager } from '../../../lib/relief';
import { fittedFrame } from '../apps/functions';
import { AppDefinition } from '../apps/models';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';
import { SessionWindow } from '../session-window/session-window';

@Component({
  selector: 'app-desktop-window',
  imports: [ReliefWindow, SessionWindow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-window.html',
  styleUrl: './desktop-window.css',
})
export class DesktopWindow {
  readonly app = input.required<AppDefinition>();

  readonly #session = inject(DesktopSession);
  readonly #notifications = inject(NotificationQueue);
  readonly #manager = inject(ReliefWindowManager);

  protected readonly _frame = computed(() => fittedFrame(this.app().frame, this.#manager.size()));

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
