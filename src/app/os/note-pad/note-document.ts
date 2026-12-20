import { Injectable, computed, inject, signal } from '@angular/core';
import { FileSystem } from '../files/file-system';
import { DesktopFile } from '../files/models';
import { NotificationQueue } from '../notifications/notification-queue';
import { STARTING_NOTE, UNTITLED_NOTE } from './constants';
import { wordCount } from './functions';

@Injectable()
export class NoteDocument {
  readonly #files = inject(FileSystem);
  readonly #notifications = inject(NotificationQueue);
  readonly #name = signal(UNTITLED_NOTE);
  readonly #file = signal<DesktopFile | null>(null);

  readonly text = signal(STARTING_NOTE);
  readonly name = this.#name.asReadonly();
  readonly file = this.#file.asReadonly();
  readonly words = computed(() => wordCount(this.text()));

  load(file: DesktopFile): void {
    this.text.set(file.content ?? '');
    this.#name.set(file.name);
    this.#file.set(file);
  }

  saveTo(folder: string, name: string): void {
    const file = this.#files.saveText(folder, name, this.text());
    this.#name.set(file.name);
    this.#file.set(file);
    this.#notifications.notify(
      'Saved',
      `${file.name} is in ${this.#files.nameOf(folder)}.`,
      'document',
    );
  }
}
