import { Injectable, inject } from '@angular/core';
import { DOCK_ENTRIES, TRASH_DOCK_ID } from '../apps/constants';
import { TEXT_KIND, TRASH_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { isFolder } from '../files/functions';
import { DesktopFile } from '../files/models';
import { NoteDocument } from '../note-pad/note-document';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';

const notInstalled = 'Not installed on this desktop yet.';

@Injectable()
export class Launcher {
  readonly #session = inject(DesktopSession);
  readonly #files = inject(FileSystem);
  readonly #note = inject(NoteDocument);
  readonly #notifications = inject(NotificationQueue);

  openFile(file: DesktopFile): void {
    if (isFolder(file)) {
      this.#files.show(file.id);
      this.#session.open('finder');
    } else if (file.opens) {
      this.#session.open(file.opens);
    } else if (file.kind === TEXT_KIND) {
      this.#note.load(file);
      this.#session.open('notepad');
    } else if (file.kind === 'Application') {
      this.#notifications.notify(file.name, notInstalled, 'warning');
    } else {
      this.#notifications.notify(
        `Opening ${file.name}`,
        'Every pixel is a place.',
        file.icon,
      );
    }
  }

  openFolder(folder: string): void {
    this.#files.show(folder);
    this.#session.open('finder');
  }

  launch(entryId: string): void {
    const entry = DOCK_ENTRIES.find((e) => e.id === entryId);
    if (!entry) return;
    if (entry.id === TRASH_DOCK_ID) return this.openFolder(TRASH_ID);
    const minimized = this.#session.windows().minimized;
    const docked = entry.runs?.find((id) => minimized.includes(id));
    const app = docked ?? entry.opens;
    if (app) this.#session.open(app);
    else this.#notifications.notify(entry.label, notInstalled, 'warning');
  }
}
