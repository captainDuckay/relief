import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { readPitch } from '../core/painter';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { ReliefLockSignIn } from './lock-sign-in/lock-sign-in';
import { ReliefLockUsers } from './lock-users/lock-users';
import { LockScreenUser } from './models';

/** The clock sits on a plane this many times closer than the lock screen's. */
const clockMagnification = 4;
const clockTickMs = 10_000;
const singleUserId = 'user';

/**
 * The lock screen: the time on a plane four times closer, the date, and
 * signing in. With several `users` it first shows who can sign in, then
 * the password of the one chosen, with Switch User (or Escape) to go back.
 * With none it signs in the one `user`. A wrong password says so; the right
 * one (or any, when the password is empty) unlocks. It covers the whole
 * screen and holds focus until then.
 */
@Component({
  selector: 'rl-lock-screen',
  imports: [ReliefSurface, ReliefText, ReliefLockUsers, ReliefLockSignIn],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'dialog', 'aria-modal': 'true', '[attr.aria-label]': '_label()' },
  templateUrl: './lock-screen.html',
  styleUrl: './lock-screen.css',
})
export class ReliefLockScreen {
  /** The one person who signs in when there are no `users`. */
  readonly user = input('Ada');
  /** The people who can sign in. With more than one, the lock screen asks who first. */
  readonly users = input<readonly LockScreenUser[]>([]);
  /** The id of the person signing in; empty shows the list when there are several. */
  readonly chosenUser = model('');
  /** The password that unlocks for anyone without their own; empty accepts anything typed. */
  readonly password = input('');
  readonly hint = input('');
  readonly unlocked = output<void>();
  /** Who signed in, as the lock screen unlocks. */
  readonly signedIn = output<LockScreenUser>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #now = signal(new Date());

  protected readonly _pitch = signal(3);
  protected readonly _lastUser = signal('');
  protected readonly _people = computed<readonly LockScreenUser[]>(() =>
    this.users().length ? this.users() : [{ id: singleUserId, name: this.user() }],
  );
  protected readonly _canSwitch = computed(() => this._people().length > 1);
  protected readonly _chosen = computed(() => {
    const people = this._people();
    return (
      people.find((p) => p.id === this.chosenUser()) ?? (people.length === 1 ? people[0] : null)
    );
  });
  protected readonly _label = computed(() => {
    const chosen = this._chosen();
    return chosen ? `Locked. ${chosen.name}` : 'Locked. Choose who is signing in.';
  });
  protected readonly _time = computed(() =>
    this.#now().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  protected readonly _date = computed(() =>
    this.#now().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }),
  );
  protected readonly _clockPitch = computed(() => this._pitch() * clockMagnification);

  readonly #ticking = (() => {
    const timer = setInterval(() => this.#now.set(new Date()), clockTickMs);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    return timer;
  })();

  readonly #measuring = afterRenderEffect(() => {
    this.#env.version();
    const parent = this.#host.parentElement;
    if (parent) this._pitch.set(readPitch(parent));
  });

  protected _choose(person: LockScreenUser): void {
    this.chosenUser.set(person.id);
  }

  protected _switchUser(): void {
    this._lastUser.set(this._chosen()?.id ?? '');
    this.chosenUser.set('');
  }

  protected _onSignedIn(person: LockScreenUser): void {
    this.signedIn.emit(person);
    this.unlocked.emit();
  }
}
