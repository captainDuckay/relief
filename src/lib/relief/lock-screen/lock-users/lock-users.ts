import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  linkedSignal,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { wrappedIndex } from '../../core/functions';
import { ReliefLockUser } from '../lock-user/lock-user';
import { LockScreenUser } from '../models';

const stepKeys: Record<string, 1 | -1> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * The people who can sign in, side by side. The arrow keys move between
 * them; Enter, Space or a press chooses one.
 */
@Component({
  selector: 'div[rl-lock-users]',
  imports: [ReliefLockUser],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-label': 'Choose who is signing in',
    '(keydown)': '_onKey($event)',
  },
  templateUrl: './lock-users.html',
  styleUrl: './lock-users.css',
})
export class ReliefLockUsers {
  readonly users = input.required<readonly LockScreenUser[]>();
  /** The person whose button takes focus first, such as the one who just switched away. */
  readonly focusUser = input('');
  readonly chosen = output<LockScreenUser>();

  private readonly buttons = viewChildren(ReliefLockUser, { read: ElementRef });

  /** The button that takes Tab: the last one focused, at first the `focusUser` or the first. */
  protected readonly _tabbable = linkedSignal(() => {
    const users = this.users();
    return users.some((u) => u.id === this.focusUser()) ? this.focusUser() : (users[0]?.id ?? '');
  });

  readonly #focusing = afterNextRender(() => this.#focus(this._tabbable()));

  protected _onKey(event: KeyboardEvent): void {
    const step = stepKeys[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = this.buttons().map((b) => b.nativeElement as HTMLElement);
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    buttons[wrappedIndex(at, step, buttons.length)]?.focus();
  }

  #focus(id: string): void {
    const index = this.users().findIndex((u) => u.id === id);
    const button: HTMLElement | undefined = this.buttons()[index]?.nativeElement;
    button?.focus();
  }
}
