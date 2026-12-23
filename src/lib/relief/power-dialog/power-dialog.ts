import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { bigIcon } from '../core/big-icons';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { ReliefTiles } from '../tiles/tiles';
import { blockerReasons, blockersText, countdownText } from './functions';
import { PowerBlocker, PowerChoice } from './models';

const TICK_MS = 1000;

/**
 * Asks what to do when you are done: sleep, restart, shut down. The last
 * choice is the default, and happens by itself when `seconds` have passed.
 * With `blockers`, programs that are not finished, it names them and waits.
 */
@Component({
  selector: 'rl-power-dialog',
  imports: [ReliefDialog, ReliefTiles, ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './power-dialog.html',
  styleUrl: './power-dialog.css',
})
export class ReliefPowerDialog {
  readonly open = model(false);
  readonly title = input('Done for now?');
  readonly choices = input.required<readonly PowerChoice[]>();
  /** Programs that are not finished; while there are any, nothing happens by itself. */
  readonly blockers = input<readonly PowerBlocker[]>([]);
  /** Seconds until the default choice happens by itself; 0 waits for an answer. */
  readonly seconds = input(60, { transform: numberAttribute });
  readonly width = input(290, { transform: numberAttribute });
  readonly chosen = output<PowerChoice>();

  protected readonly _glyph = bigIcon('power');
  protected readonly _left = signal(0);
  protected readonly _default = computed(() => this.choices().at(-1));
  protected readonly _blockers = computed(() => blockersText(this.blockers()));
  protected readonly _reasons = computed(() => blockerReasons(this.blockers()));
  readonly #waiting = computed(() => !!this.blockers().length || !this.seconds());
  protected readonly _countdown = computed(() =>
    countdownText(this._default(), this._left(), this.#waiting()),
  );

  readonly #counting = effect((onCleanup) => {
    if (!this.open() || this.#waiting()) return;
    this._left.set(this.seconds());
    const timer = setInterval(() => this.#tick(), TICK_MS);
    onCleanup(() => clearInterval(timer));
  });

  protected _choose(choice: PowerChoice): void {
    this.open.set(false);
    this.chosen.emit(choice);
  }

  #tick(): void {
    this._left.update((left) => left - 1);
    const choice = untracked(this._default);
    if (this._left() <= 0 && choice) this._choose(choice);
  }
}
