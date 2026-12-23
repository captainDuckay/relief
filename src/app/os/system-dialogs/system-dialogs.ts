import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  FileDialogOpen,
  FileDialogSave,
  LauncherApp,
  OverviewWindow,
  PasswordVerifier,
  ReliefAlert,
  ReliefAppLauncher,
  ReliefAppSwitcher,
  ReliefButton,
  ReliefFileDialog,
  ReliefLockScreen,
  ReliefPowerDialog,
  ReliefShortcutHelp,
  ReliefWindowOverview,
  SwitcherApp,
} from '../../../lib/relief';
import { launcherApps, overviewWindows } from '../apps/functions';
import { OpenProgram } from '../apps/models';
import { WindowId } from '../apps/types';
import { DOCUMENTS_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { ReplaceAlert } from '../files/replace-alert/replace-alert';
import { trashContents } from '../files/functions';
import { Launcher } from '../launcher/launcher';
import { Accounts, Power, Programs } from '../machine/machine';
import { NoteDocument } from '../note-pad/note-document';
import { NotificationQueue } from '../notifications/notification-queue';
import { ProgramRequests } from '../program-requests/program-requests';
import { ScreenKeyboard } from '../screen-keyboard/screen-keyboard';
import { DesktopSession } from '../session/desktop-session';
import { POWER_CHOICES } from './constants';

@Component({
  selector: 'app-system-dialogs',
  imports: [
    ReliefAppSwitcher,
    ReliefLockScreen,
    ReliefFileDialog,
    ReliefAlert,
    ReliefButton,
    ReliefShortcutHelp,
    ReliefWindowOverview,
    ReliefAppLauncher,
    ReliefPowerDialog,
    ReplaceAlert,
    ProgramRequests,
    ScreenKeyboard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-dialogs.html',
})
export class SystemDialogs {
  protected readonly _session = inject(DesktopSession);
  protected readonly _files = inject(FileSystem);
  protected readonly _note = inject(NoteDocument);
  protected readonly _power = inject(Power);
  readonly #accounts = inject(Accounts);
  readonly #programs = inject(Programs);
  readonly #launcher = inject(Launcher);
  readonly #notifications = inject(NotificationQueue);

  protected readonly _powerChoices = computed(() =>
    POWER_CHOICES.filter(({ id }) => id !== 'sleep' || this._power.canSleep()),
  );
  protected readonly _applications = computed(() => launcherApps(this.#programs.installed()));
  protected readonly _windows = computed(() =>
    overviewWindows(this._session.switcherApps(), this._session.openPrograms()),
  );
  protected readonly _verify: PasswordVerifier = (user, password) =>
    this.#accounts.verify(user, password);

  /** The last one stays, so that its alert keeps its words while it closes. */
  protected readonly _stuck = linkedSignal<OpenProgram | null, OpenProgram | null>({
    source: this._session.stuck,
    computation: (stuck, previous) => stuck ?? previous?.value ?? null,
  });

  readonly #document = inject(DOCUMENT);
  /** An open dialog is above everything, the lock screen too. What programs ask comes back afterwards. */
  readonly #closesDialogsWhenLocked = effect(() => {
    if (!this._session.locked()) return;
    for (const dialog of this.#document.querySelectorAll<HTMLDialogElement>('dialog[open]')) {
      dialog.close();
    }
  });

  protected readonly _dialogFolder = signal(DOCUMENTS_ID);
  protected readonly _trashMessage = computed(
    () => `The Trash holds ${trashContents(this._files.trash())}.`,
  );

  protected _switchTo(app: SwitcherApp): void {
    this._session.open(app.id as WindowId);
  }

  protected _goTo(window: OverviewWindow): void {
    this._session.open(window.id as WindowId);
  }

  protected _closeWindow(window: OverviewWindow): void {
    this._session.close(window.id as WindowId);
  }

  protected _start(app: LauncherApp): void {
    this.#launcher.start(app.id);
  }

  protected _stop(choice: string): void {
    if (choice === 'sleep') {
      this._session.lock();
      this._power.sleep();
      return;
    }
    this._session.logOut();
    if (choice === 'restart') this._power.restart();
    else this._power.shutDown();
  }

  protected _onOpened({ file }: FileDialogOpen): void {
    const found = this._files.find(file.id);
    if (found) this.#launcher.openFile(found);
  }

  /** A note that would be written over another file, while the person thinks about it. */
  protected readonly _replacing = signal<FileDialogSave | null>(null);

  protected _onSaved(place: FileDialogSave): void {
    if (place.replaces) this._replacing.set(place);
    else this._note.saveTo(place.folder, place.name);
  }

  protected _replace(): void {
    const place = this._replacing();
    this._replacing.set(null);
    if (place) this._note.saveTo(place.folder, place.name);
  }

  protected _keep(): void {
    this._replacing.set(null);
    this._session.showFileDialog('save');
  }

  protected _emptyTrash(): void {
    const contents = trashContents(this._files.trash());
    this._session.emptyTrashAlert.set(false);
    this._files.emptyTrash();
    this.#notifications.notify('Trash emptied', `${contents} gone for good.`, 'trash');
  }
}
