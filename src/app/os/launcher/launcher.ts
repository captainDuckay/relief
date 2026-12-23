import { Injectable, inject } from '@angular/core';
import { APPLICATIONS_DOCK_ID, APPS, DOCK_ENTRIES, TRASH_DOCK_ID } from '../apps/constants';
import { TEXT_KIND, TRASH_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { isFolder } from '../files/functions';
import { DesktopFile } from '../files/models';
import { Programs } from '../machine/machine';
import { NoteDocument } from '../note-pad/note-document';
import { NotificationQueue } from '../notifications/notification-queue';
import { DesktopSession } from '../session/desktop-session';

const notInstalled = 'Not installed on this desktop yet.';

@Injectable()
export class Launcher {
  readonly #session = inject(DesktopSession);
  readonly #programs = inject(Programs);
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
      this.#notifications.notify(`Opening ${file.name}`, 'Every pixel is a place.', file.icon);
    }
  }

  openFolder(folder: string): void {
    this.#files.show(folder);
    this.#session.open('finder');
  }

  /** Starts something from the list of applications. */
  start(id: string): void {
    const app = APPS.find((known) => known.id === id);
    if (app) this.#session.open(app.id);
    else this.#programs.launch(id);
  }

  launch(entryId: string): void {
    const entry = DOCK_ENTRIES.find((e) => e.id === entryId);
    if (!entry || entry.program) return this.#showProgram(entry?.program ?? entryId);
    if (entry.id === TRASH_DOCK_ID) return this.openFolder(TRASH_ID);
    if (entry.id === APPLICATIONS_DOCK_ID) return this.#session.applications.set(true);
    const minimized = this.#session.windows().minimized;
    const docked = entry.runs?.find((id) => minimized.includes(id));
    const app = docked ?? entry.opens;
    if (app) this.#session.open(app);
    else this.#notifications.notify(entry.label, notInstalled, 'warning');
  }

  /** Brings a running program forward, the window used last first; starts one that is not running. */
  #showProgram(program: string): void {
    const windows = this.#session.openPrograms().filter((open) => open.program.id === program);
    const { order } = this.#session.windows();
    const last = order.filter((id) => windows.some((open) => open.id === id)).at(-1);
    if (last) this.#session.open(last);
    else this.#programs.launch(program);
  }
}
