import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ReliefMenuBarButton } from '../../../../lib/relief';
import { COUNTDOWN_TICK_MS } from '../constants';
import { recordingTime } from '../functions';
import { ScreenCapture } from '../screen-capture';

/**
 * In the menu bar while a picture is about to be taken or the screen is being
 * recorded, so that nobody is recorded without seeing it. Pressing it stops.
 */
@Component({
  selector: 'app-capture-mark',
  imports: [ReliefMenuBarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './capture-mark.html',
  styleUrl: './capture-mark.css',
})
export class CaptureMark {
  protected readonly _capture = inject(ScreenCapture);
  readonly #now = signal(Date.now());

  protected readonly _time = computed(() => {
    const recording = this._capture.recording();
    return recording && recordingTime(this.#now() - recording.startedAt);
  });

  readonly #ticking = effect((onCleanup) => {
    if (!this._capture.recording()) return;
    this.#now.set(Date.now());
    const timer = setInterval(() => this.#now.set(Date.now()), COUNTDOWN_TICK_MS);
    onCleanup(() => clearInterval(timer));
  });
}
