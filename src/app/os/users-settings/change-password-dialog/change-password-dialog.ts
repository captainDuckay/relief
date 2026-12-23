import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefButton, ReliefDialog, ReliefTextField } from '../../../../lib/relief';
import { Accounts } from '../../machine/machine';
import { repeatProblem } from '../functions';

@Component({
  selector: 'app-change-password-dialog',
  imports: [ReliefButton, ReliefDialog, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password-dialog.html',
  styleUrl: './change-password-dialog.css',
})
export class ChangePasswordDialog {
  readonly #accounts = inject(Accounts);
  readonly open = model(false);
  /** The id of the person whose password it is. */
  readonly user = input.required<string>();
  readonly changed = output<void>();

  protected readonly _formId = 'change-password';
  protected readonly _current = signal('');
  protected readonly _next = signal('');
  protected readonly _again = signal('');
  readonly #refused = signal<string | null>(null);
  /** Said until something else is typed. */
  protected readonly _wrong = computed(() =>
    this.#refused() === this._current() ? 'Wrong password.' : '',
  );
  protected readonly _problem = computed(() => repeatProblem(this._next(), this._again()));
  protected readonly _ready = computed(
    () => !!this._current() && !!this._next() && this._next() === this._again(),
  );
  protected readonly _first = viewChild<ReliefTextField>('first');

  readonly #startOver = effect(() => {
    this.open();
    for (const field of [this._current, this._next, this._again]) field.set('');
    this.#refused.set(null);
  });

  protected async _submit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this._ready()) return;
    const current = this._current();
    if (await this.#accounts.changePassword(this.user(), current, this._next())) {
      this.open.set(false);
      this.changed.emit();
      return;
    }
    this.#refused.set(current);
    this._first()?.focus();
  }
}
