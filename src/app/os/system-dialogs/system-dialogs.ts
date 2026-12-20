import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FileDialogOpen,
  FileDialogSave,
  ReliefAlert,
  ReliefAppSwitcher,
  ReliefButton,
  ReliefFileDialog,
  ReliefLockScreen,
  ReliefShortcutHelp,
  SwitcherApp,
} from '../../../lib/relief';
import { AppId } from '../apps/types';
import { DOCUMENTS_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { trashContents } from '../files/functions';
import { Launcher } from '../launcher/launcher';
import { NoteDocument } from '../note-pad/note-document';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';

@Component({
  selector: 'app-system-dialogs',
  imports: [
    ReliefAppSwitcher,
    ReliefLockScreen,
    ReliefFileDialog,
    ReliefAlert,
    ReliefButton,
    ReliefShortcutHelp,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-dialogs.html',
})
export class SystemDialogs {
  protected readonly _session = inject(DesktopSession);
  protected readonly _files = inject(FileSystem);
  protected readonly _note = inject(NoteDocument);
  readonly #launcher = inject(Launcher);
  readonly #notifications = inject(NotificationQueue);

  protected readonly _dialogFolder = signal(DOCUMENTS_ID);
  protected readonly _trashMessage = computed(
    () => `The Trash holds ${trashContents(this._files.trash())}.`,
  );

  protected _switchTo(app: SwitcherApp): void {
    this._session.open(app.id as AppId);
  }

  protected _onOpened({ file }: FileDialogOpen): void {
    const found = this._files.find(file.id);
    if (found) this.#launcher.openFile(found);
  }

  protected _onSaved({ folder, name }: FileDialogSave): void {
    this._note.saveTo(folder, name);
  }

  protected _emptyTrash(): void {
    const contents = trashContents(this._files.trash());
    this._session.emptyTrashAlert.set(false);
    this._files.emptyTrash();
    this.#notifications.notify(
      'Trash emptied',
      `${contents} gone for good.`,
      'trash',
    );
  }
}
