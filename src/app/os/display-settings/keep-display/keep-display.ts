import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  model,
  output,
  signal,
} from '@angular/core';
import { ReliefAlert, ReliefButton } from '../../../../lib/relief';
import { KEEP_SECONDS } from '../constants';
import { keepLine } from '../functions';

/** Asks whether the picture can still be seen, and takes no answer for a no. */
@Component({
  selector: 'app-keep-display',
  imports: [ReliefAlert, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './keep-display.html',
})
export class KeepDisplay {
  readonly open = model(false);
  readonly kept = output<void>();
  /** Nobody could see it, or they did not like it. */
  readonly undone = output<void>();

  readonly #left = signal(KEEP_SECONDS);
  protected readonly _line = computed(() => keepLine(this.#left()));

  readonly #countingDown = effect((onCleanup) => {
    if (!this.open()) return;
    this.#left.set(KEEP_SECONDS);
    const timer = setInterval(() => {
      this.#left.update((seconds) => seconds - 1);
      if (!this.#left()) this._undo();
    }, 1000);
    onCleanup(() => clearInterval(timer));
  });

  protected _onOpenChange(open: boolean): void {
    if (!open && this.open()) this._undo();
  }

  protected _keep(): void {
    this.open.set(false);
    this.kept.emit();
  }

  protected _undo(): void {
    this.open.set(false);
    this.undone.emit();
  }
}
