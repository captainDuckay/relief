import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { ReliefButton, ReliefText } from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { DesktopSession } from '../session/desktop-session';

@Component({
  selector: 'app-users-settings',
  imports: [ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users-settings.html',
  styleUrl: './users-settings.css',
})
export class UsersSettings {
  readonly #session = inject(DesktopSession);
  protected readonly _commands = inject(DesktopCommands);

  protected readonly _users = computed(() =>
    this.#session.users.map((user) => ({
      id: user.id,
      line:
        user.id === this.#session.user()?.id
          ? `${user.name}, signed in`
          : user.name,
    })),
  );
}
