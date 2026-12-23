import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { CaptureKind, CaptureOptions, DEFAULT_CAPTURE, ScreenArea } from '../../../lib/relief';
import { Capture } from '../machine/machine';
import { PixelArea } from '../machine/models';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';
import { COUNTDOWN_TICK_MS } from './constants';
import { captureAsk } from './functions';

/** Two frames: one to take the bar away, one for the screen to show it. */
const painted = (): Promise<void> =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** Taking a picture or a recording of the screen, from the bar to the notification. */
@Injectable()
export class ScreenCapture {
  readonly #capture = inject(Capture);
  readonly #session = inject(DesktopSession);
  readonly #notifications = inject(NotificationQueue);

  /** The bar is on the screen. */
  readonly open = signal(false);
  readonly options = signal<CaptureOptions>(DEFAULT_CAPTURE);
  /** The part of the screen that was picked last, in tiles. */
  readonly area = signal<ScreenArea | null>(null);
  /** Seconds left before it is taken; null when nothing is waiting. */
  readonly countdown = signal<number | null>(null);
  readonly recording = computed(() => this.#capture.recording());

  #timer: ReturnType<typeof setInterval> | undefined;
  readonly #stopsCounting = inject(DestroyRef).onDestroy(() => clearInterval(this.#timer));

  /** Nobody takes pictures of a locked screen. */
  readonly #closesWhenLocked = effect(() => {
    if (!this.#session.locked()) return;
    this.open.set(false);
    this.cancel();
  });

  /** Shows the bar, set to a picture or a recording. While one is recording, asking for one stops it. */
  show(kind: CaptureKind): void {
    if (kind === 'recording' && this.recording()) return this.stop();
    this.cancel();
    this.options.update((options) => ({ ...options, kind }));
    this.open.set(true);
  }

  /** Takes it after its delay. `measure` tells where it is by then. */
  take(measure: () => PixelArea | null): void {
    const options = this.options();
    this.open.set(false);
    if (!options.delay) {
      void this.#take(options, measure);
      return;
    }
    this.countdown.set(options.delay);
    this.#timer = setInterval(() => {
      const left = (this.countdown() ?? 0) - 1;
      this.countdown.set(left);
      if (left > 0) return;
      this.cancel();
      void this.#take(options, measure);
    }, COUNTDOWN_TICK_MS);
  }

  cancel(): void {
    clearInterval(this.#timer);
    this.countdown.set(null);
  }

  stop(): void {
    this.#capture.stop();
  }

  async #take(options: CaptureOptions, measure: () => PixelArea | null): Promise<void> {
    if (options.kind === 'recording' && this.recording()) this.stop();
    await painted();
    const made = await this.#capture.take(captureAsk(options, measure()));
    const isPicture = options.kind === 'picture';
    const icon = isPicture ? 'camera' : 'record';
    if (!made) {
      const title = isPicture ? 'No picture was taken' : 'Nothing was recorded';
      this.#notifications.notify(title, 'Something was in the way. Try again.', icon);
      return;
    }
    this.#notifications.notify(isPicture ? 'Picture taken' : 'Recorded', made.detail, icon, [
      { label: 'Show', run: () => this.#capture.show(made.id) },
      { label: 'Delete', run: () => this.#capture.remove(made.id) },
    ]);
  }
}
