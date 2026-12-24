import { Injectable, computed, signal } from '@angular/core';
import { FileDialogMode, LockScreenUser } from '../../../lib/relief';
import { DEFAULT_WINDOWS } from '../apps/constants';
import {
  appsOnDesk,
  frontApp,
  switcherApps,
  withClosed,
  withMinimized,
  withOpened,
  withRaised,
} from '../apps/functions';
import { AppId } from '../apps/types';
import { USERS } from './constants';
import { firstName } from './functions';
import { FocusRequest } from './models';

@Injectable()
export class DesktopSession {
  readonly users = USERS;

  readonly #user = signal<LockScreenUser | null>(null);
  readonly #locked = signal(true);
  readonly #windows = signal(DEFAULT_WINDOWS);
  readonly #focusRequest = signal<FocusRequest | null>(null);

  readonly user = this.#user.asReadonly();
  readonly userFirstName = computed(() => firstName(this.#user()?.name ?? ''));
  readonly locked = this.#locked.asReadonly();
  readonly chosenUser = signal('');

  readonly windows = this.#windows.asReadonly();
  readonly onDesk = computed(() => appsOnDesk(this.#windows()));
  readonly front = computed(() => frontApp(this.#windows()));
  readonly switcherApps = computed(() => switcherApps(this.#windows()));
  readonly focusRequest = this.#focusRequest.asReadonly();

  readonly fileDialogOpen = signal(false);
  readonly fileDialogMode = signal<FileDialogMode>('open');
  readonly emptyTrashAlert = signal(false);
  readonly shortcutHelp = signal(false);

  isOpen(id: AppId): boolean {
    return this.#windows().order.includes(id);
  }

  open(id: AppId): void {
    this.#windows.update((state) => withOpened(state, id));
    this.#focusRequest.set({ app: id });
  }

  close(id: AppId): void {
    this.#windows.update((state) => withClosed(state, id));
    const next = this.front();
    if (next) this.#focusRequest.set({ app: next });
  }

  minimize(id: AppId): void {
    this.#windows.update((state) => withMinimized(state, id));
  }

  raise(id: AppId): void {
    this.#windows.update((state) => withRaised(state, id));
  }

  showFileDialog(mode: FileDialogMode): void {
    this.fileDialogMode.set(mode);
    this.fileDialogOpen.set(true);
  }

  signIn(user: LockScreenUser): void {
    this.#user.set(user);
    this.chosenUser.set(user.id);
    this.#locked.set(false);
  }

  lock(): void {
    this.chosenUser.set(this.#user()?.id ?? '');
    this.#closeDialogs();
    this.#locked.set(true);
  }

  logOut(): void {
    this.#user.set(null);
    this.chosenUser.set('');
    this.#windows.set(DEFAULT_WINDOWS);
    this.#closeDialogs();
    this.#locked.set(true);
  }

  /** An open dialog lies above everything, the lock screen too. */
  #closeDialogs(): void {
    this.fileDialogOpen.set(false);
    this.emptyTrashAlert.set(false);
    this.shortcutHelp.set(false);
  }
}
