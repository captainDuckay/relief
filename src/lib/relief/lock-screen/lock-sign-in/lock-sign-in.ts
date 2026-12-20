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
import { avatarBitmap, checkPassword, passwordError } from '../functions';
import { LockScreenUser } from '../models';

/**
 * Signing in as one person: their avatar and name, a password field and
 * Unlock. A wrong password says so and clears the field. With
 * `canSwitch`, a Switch User button (or Escape) goes back to the list.
 */
@Component({
  selector: 'form[rl-lock-sign-in]',
  imports: [ReliefTiles, ReliefText, ReliefTextField, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': '"Sign in as " + user().name',
    '(submit)': '_onSubmit($event)',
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
  readonly canSwitch = input(false, { transform: booleanAttribute });
  readonly signedIn = output<LockScreenUser>();
  readonly switchUser = output<void>();

  protected readonly _entered = linkedSignal(() => {
    this.user();
    return '';
  });
  protected readonly _error = signal('');
  protected readonly _avatar = computed(() => avatarBitmap(this.user().avatar ?? 'user'));
  protected readonly _hint = computed(() => this.user().hint ?? this.hint());
  private readonly field = viewChild.required(ReliefTextField);

  readonly #focusing = afterNextRender(() => this.field().focus());

  protected _onSubmit(event: Event): void {
    event.preventDefault();
    const user = this.user();
    const check = checkPassword(this._entered(), user.password ?? this.password());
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
