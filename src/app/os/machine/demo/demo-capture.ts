import { Injectable, inject, signal } from '@angular/core';
import { Capture } from '../machine';
import { CaptureAsk, Captured, Recording } from '../models';
import { DemoProgramNotifications } from './demo-program-notifications';

/** A web page cannot see the screen it is on, so the demo makes nothing and says so. */
@Injectable()
export class DemoCapture extends Capture {
  readonly #notifications = inject(DemoProgramNotifications);
  readonly #recording = signal<Recording | null>(null);
  #finish: () => void = () => undefined;
  #made = 0;

  readonly recording = this.#recording.asReadonly();

  async take({ kind }: CaptureAsk): Promise<Captured | null> {
    if (kind === 'recording') await this.#record();
    return {
      id: `capture-${this.#made++}`,
      detail:
        kind === 'picture'
          ? 'Only for show: a web page cannot see your screen. On a computer it is in Pictures.'
          : 'Only for show: a web page cannot see your screen. On a computer it is in Films.',
    };
  }

  stop(): void {
    this.#recording.set(null);
    this.#finish();
  }

  show(): void {
    this.#notifications.post({
      title: 'Nothing to show',
      body: 'A web page cannot see your screen, so nothing was made.',
      icon: 'camera',
    });
  }

  remove(): void {}

  #record(): Promise<void> {
    this.#recording.set({ startedAt: Date.now() });
    return new Promise((resolve) => (this.#finish = resolve));
  }
}
