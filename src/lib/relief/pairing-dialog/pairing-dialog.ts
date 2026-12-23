import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { spacedCode } from './functions';
import { PairingMode } from './types';

/**
 * Makes sure that the device about to be paired is the one at hand. Either
 * both show a code and the person says whether they are the same, or the
 * code has to be typed on the device; then whoever opened the dialog closes
 * it when that has happened.
 */
@Component({
  selector: 'rl-pairing-dialog',
  imports: [ReliefDialog, ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pairing-dialog.html',
  styleUrl: './pairing-dialog.css',
})
export class ReliefPairingDialog {
  readonly open = model(false);
  /** The name of the other device. */
  readonly device = input.required<string>();
  readonly code = input.required<string>();
  readonly mode = input<PairingMode>('compare');
  readonly width = input(200, { transform: numberAttribute });
  /** The person says that the codes are the same. */
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly _title = computed(() => `Pair ${this.device()}?`);
  protected readonly _comparing = computed(() => this.mode() === 'compare');
  protected readonly _message = computed(() =>
    this._comparing()
      ? `Does ${this.device()} show the same code?`
      : `Type this code on ${this.device()}, then press Enter there.`,
  );
  protected readonly _code = computed(() => spacedCode(this.code()));

  protected _confirm(): void {
    this.open.set(false);
    this.confirmed.emit();
  }

  protected _onOpenChange(open: boolean): void {
    if (!open) this._cancel();
  }

  protected _cancel(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.cancelled.emit();
  }
}
