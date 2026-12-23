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
  viewChild,
  booleanAttribute,
} from '@angular/core';
import { bigIcon } from '../core/big-icons';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefMenu } from '../menu/menu';
import { MenuItem } from '../menu/models';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefTiles } from '../tiles/tiles';
import { PasswordPerson } from './models';

let nextFormId = 0;

/**
 * Asks for a password before something can go on: joining a wireless
 * network, installing an update, opening a keyring. It only collects the
 * password; whoever opened it checks it, sets `checking` meanwhile, and
 * then closes it or sets `error`, which clears the field for another try.
 * With several `people` it asks whose password it is, and with a `nameLabel`
 * for a name too, as networks at work do.
 */
@Component({
  selector: 'rl-password-dialog',
  imports: [ReliefDialog, ReliefTiles, ReliefText, ReliefTextField, ReliefMenu, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './password-dialog.html',
  styleUrl: './password-dialog.css',
})
export class ReliefPasswordDialog {
  readonly open = model(false);
  readonly title = input('Password needed');
  /** What the password is for, in one sentence. */
  readonly message = input('');
  /** More about who asks, such as the program and what it wants to do. */
  readonly detail = input('');
  readonly fieldLabel = input('Password');
  /** Who can give their password; with more than one there is a choice. */
  readonly people = input<readonly PasswordPerson[]>([]);
  /** The id of the one whose password it is; the first when it is empty. */
  readonly person = model('');
  /** Asks for a name beside the password, under this label. */
  readonly nameLabel = input('');
  readonly name = model('');
  readonly confirmLabel = input('Continue');
  /** Why the last password did not do. */
  readonly error = input('');
  /** The password is being checked: nothing can be changed until there is an answer. */
  readonly checking = input(false, { transform: booleanAttribute });
  readonly width = input(200, { transform: numberAttribute });
  readonly submitted = output<string>();
  /** The dialog was left without a password. */
  readonly cancelled = output<void>();

  protected readonly _formId = `rl-password-dialog-${nextFormId++}`;
  protected readonly _glyph = bigIcon('lock');
  protected readonly _entered = signal('');
  protected readonly _confirm = computed(() =>
    this.checking() ? 'Checking…' : this.confirmLabel(),
  );
  protected readonly _canConfirm = computed(
    () => !!this._entered() && !this.checking() && (!this.nameLabel() || !!this.name().trim()),
  );
  protected readonly _person = computed(
    () => this.people().find(({ id }) => id === this.person()) ?? this.people()[0],
  );
  protected readonly _people = computed<readonly MenuItem[]>(() =>
    this.people().map(({ id, name }) => ({
      value: id,
      label: name,
      checked: id === this._person()?.id,
    })),
  );

  private readonly field = viewChild.required<ReliefTextField>('passwordField');
  private readonly nameField = viewChild<ReliefTextField>('nameField');

  readonly #startOver = effect(() => {
    this.open();
    this.error();
    if (!this.checking()) this._entered.set('');
  });

  readonly #tryAgain = effect(() => {
    if (this.error() && !this.checking() && this.open()) this.field().focus();
  });

  protected _focusField(): void {
    const first = this.name() ? this.field() : (this.nameField() ?? this.field());
    first.focus();
  }

  /** Afterwards: the menu takes the focus back when it closes. */
  protected _choosePerson({ value }: MenuItem): void {
    this.person.set(value ?? '');
    queueMicrotask(() => this.field().focus());
  }

  protected _submit(event: Event): void {
    event.preventDefault();
    if (this._canConfirm()) this.submitted.emit(this._entered());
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
