import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefCheckbox } from '../checkbox/checkbox';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefText } from '../text/text';
import { ReliefChoiceRow } from './choice-row/choice-row';
import { ChoiceMade, DialogChoice } from './models';

let nextGroupId = 0;

/**
 * Asks to choose one thing from a list, for a program that cannot decide by
 * itself: which program opens a file, which screen to share. The first
 * choice is chosen to begin with. With a `rememberLabel` it also asks
 * whether to do the same next time.
 */
@Component({
  selector: 'rl-choice-dialog',
  imports: [ReliefDialog, ReliefText, ReliefButton, ReliefCheckbox, ReliefChoiceRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './choice-dialog.html',
  styleUrl: './choice-dialog.css',
})
export class ReliefChoiceDialog {
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly message = input('');
  readonly choices = input.required<readonly DialogChoice[]>();
  readonly confirmLabel = input('Choose');
  /** Shows a checkbox with this label; empty leaves it out. */
  readonly rememberLabel = input('');
  readonly width = input(200, { transform: numberAttribute });
  readonly chosen = output<ChoiceMade>();
  /** The dialog was left without a choice. */
  readonly cancelled = output<void>();

  protected readonly _group = `rl-choice-dialog-${nextGroupId++}`;
  protected readonly _selected = linkedSignal(() => (this.open() ? this.choices()[0]?.id : ''));
  protected readonly _remember = linkedSignal(() => {
    this.open();
    return false;
  });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected _focusChosen(): void {
    this.#host.querySelector<HTMLElement>('input[type=radio]:checked')?.focus();
  }

  protected _confirm(): void {
    const choice = this.choices().find(({ id }) => id === this._selected());
    if (!choice) return;
    const remember = this._remember();
    this.open.set(false);
    this.chosen.emit({ choice, remember });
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
