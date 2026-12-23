import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefButton } from '../../button/button';
import { ReliefText } from '../../text/text';
import { ReliefTextField } from '../../text-field/text-field';
import { ReliefTiles } from '../../tiles/tiles';
import { avatarBitmap, checkPassword, passwordError, verifiedPassword } from '../functions';
import { LockScreenUser } from '../models';
import { PasswordCheck, PasswordVerifier } from '../types';

/**
 * Signing in as one person: their avatar and name, a password field and
 * Unlock. A wrong password says so and clears the field; Caps Lock is
 * mentioned while it is on. With
 * `canSwitch`, a Switch User button (or Escape) goes back to the list.
 */
@Component({
  selector: 'form[rl-lock-sign-in]',
  imports: [ReliefTiles, ReliefText, ReliefTextField, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': '"Sign in as " + user().name',
    '(submit)': '_onSubmit($event)',
    '(keydown)': '_noteCapsLock($event)',
    '(keyup)': '_noteCapsLock($event)',
    '(keydown.escape)': '_onEscape($event)',
  },
  templateUrl: './lock-sign-in.html',
  styleUrl: './lock-sign-in.css',
})
export class ReliefLockSignIn {
  readonly user = input.required<LockScreenUser>();
  /** The password for a user who has none of their own; empty accepts anything. */
  readonly password = input('');
  /** The hint for a user who has none of their own. */
  readonly hint = input('');
  /** Checks the password in place of comparing it with `password`. */
  readonly verify = input<PasswordVerifier | null>(null);
  readonly canSwitch = input(false, { transform: booleanAttribute });
  readonly signedIn = output<LockScreenUser>();
  readonly switchUser = output<void>();

  protected readonly _entered = linkedSignal(() => {
    this.user();
    return '';
  });
  protected readonly _error = signal('');
  protected readonly _checking = signal(false);
  protected readonly _capsLock = signal(false);
  protected readonly _avatar = computed(() => avatarBitmap(this.user().avatar ?? 'user'));
  protected readonly _hint = computed(() => this.user().hint ?? this.hint());
  private readonly field = viewChild.required(ReliefTextField);

  readonly #focusing = afterNextRender(() => this.field().focus());

  protected async _onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this._checking()) return;
    const user = this.user();
    const verify = this.verify();
    if (!verify) {
      this.#answer(user, checkPassword(this._entered(), user.password ?? this.password()));
      return;
    }
    this._checking.set(true);
    const check = await verifiedPassword(verify, user, this._entered());
    this._checking.set(false);
    if (this.user() === user) this.#answer(user, check);
  }

  protected _noteCapsLock(event: KeyboardEvent): void {
    this._capsLock.set(!!event.getModifierState?.('CapsLock'));
  }

  #answer(user: LockScreenUser, check: PasswordCheck): void {
    this._error.set(passwordError(check));
    if (check === 'ok') {
      this.signedIn.emit(user);
      return;
    }
    this._entered.set('');
    this.field().focus();
  }

  protected _onEscape(event: Event): void {
    if (!this.canSwitch()) return;
    event.preventDefault();
    this.switchUser.emit();
  }
}
