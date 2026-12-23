import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { ReliefButton, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { Accounts } from '../machine/machine';
import { DesktopSession } from '../session/desktop-session';
import { ChangePasswordDialog } from './change-password-dialog/change-password-dialog';
import { PersonDialog } from './person-dialog/person-dialog';

@Component({
  selector: 'app-users-settings',
  imports: [ReliefText, ReliefButton, ReliefSwitch, ChangePasswordDialog, PersonDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users-settings.html',
  styleUrls: ['../system-settings/pane.css', './users-settings.css'],
})
export class UsersSettings {
  protected readonly _accounts = inject(Accounts);
  protected readonly _commands = inject(DesktopCommands);
  protected readonly _me = inject(DesktopSession).user;

  protected readonly _others = computed(() =>
    this._accounts.users().filter(({ id }) => id !== this._me()?.id),
  );
  /** Goes back by itself when the computer does not allow it. */
  protected readonly _startsOpen = linkedSignal(
    () => !!this._me() && this._accounts.signsInAtStart() === this._me()?.id,
  );
  protected readonly _adding = signal(false);
  protected readonly _changingPassword = signal(false);
  protected readonly _passwordChanged = linkedSignal({
    source: () => this._me()?.id,
    computation: () => false,
  });

  protected async _startOpen(user: string, open: boolean): Promise<void> {
    this._startsOpen.set(open);
    if (!(await this._accounts.signInAtStart(open ? user : ''))) this._startsOpen.set(!open);
  }
}
