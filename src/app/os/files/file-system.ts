import { Injectable, computed, signal } from '@angular/core';
import { DESKTOP_ID, DOCUMENTS_ID, INITIAL_FILES, TRASH_ID } from './constants';
import {
  canMoveInto,
  childrenOf,
  diskTree,
  filesByFolder,
  folderName,
  folderPath,
  folderTree,
  parentFolder,
  trashSummary,
  withCopied,
  withEmptiedTrash,
  withMoved,
  withNewFolder,
  withSavedText,
} from './functions';
import { DesktopFile } from './models';

@Injectable()
export class FileSystem {
  readonly #files = signal<readonly DesktopFile[]>(INITIAL_FILES);
  #created = 0;

  readonly files = this.#files.asReadonly();
  readonly folder = signal(DOCUMENTS_ID);
  readonly selected = signal('');

  readonly tree = computed(() => folderTree(this.#files()));
  readonly diskTree = computed(() => diskTree(this.#files()));
  readonly byFolder = computed(() => filesByFolder(this.#files()));
  readonly shown = computed(() => childrenOf(this.#files(), this.folder()));
  readonly selectedFile = computed(
    () => this.shown().find((file) => file.id === this.selected()) ?? null,
  );
  readonly folderName = computed(() =>
    folderName(this.#files(), this.folder()),
  );
  readonly folderPath = computed(() =>
    folderPath(this.#files(), this.folder()),
  );
  readonly enclosingFolder = computed(() =>
    parentFolder(this.#files(), this.folder()),
  );
  readonly showingTrash = computed(() => this.folder() === TRASH_ID);
  readonly desktop = computed(() => childrenOf(this.#files(), DESKTOP_ID));
  readonly documents = computed(() => childrenOf(this.#files(), DOCUMENTS_ID));
  readonly trash = computed(() => trashSummary(this.#files()));
  readonly trashFull = computed(() => this.trash().count > 0);

  find(id: string): DesktopFile | null {
    return this.#files().find((file) => file.id === id) ?? null;
  }

  nameOf(folder: string): string {
    return folderName(this.#files(), folder);
  }

  show(folder: string, selected = ''): void {
    this.folder.set(folder);
    this.selected.set(selected);
  }

  canMove(id: string, folder: string): boolean {
    return canMoveInto(this.#files(), id, folder);
  }

  move(id: string, folder: string): boolean {
    if (!this.canMove(id, folder)) return false;
    this.#files.update((files) => withMoved(files, id, folder));
    return true;
  }

  copy(id: string, folder: string): DesktopFile | null {
    const { files, copy } = withCopied(this.#files(), id, folder, () =>
      this.#nextId(),
    );
    this.#files.set(files);
    return copy;
  }

  newFolder(parent: string): DesktopFile {
    const { files, folder } = withNewFolder(
      this.#files(),
      parent,
      this.#nextId(),
    );
    this.#files.set(files);
    return folder;
  }

  saveText(folder: string, name: string, content: string): DesktopFile {
    const { files, file } = withSavedText(
      this.#files(),
      folder,
      name,
      content,
      this.#nextId(),
    );
    this.#files.set(files);
    return file;
  }

  emptyTrash(): void {
    this.#files.update(withEmptiedTrash);
  }

  #nextId(): string {
    return `file-${this.#created++}`;
  }
}
