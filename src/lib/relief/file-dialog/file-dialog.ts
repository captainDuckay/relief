import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefFileList } from '../file-list/file-list';
import { FileEntry } from '../file-list/models';
import { ReliefIcon } from '../icon/icon';
import { ReliefMenu } from '../menu/menu';
import { MenuItem } from '../menu/models';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { TreeNode } from '../tree/models';
import { ReliefTree } from '../tree/tree';
import { MODE_WORDS } from './constants';
import {
  ancestorIds,
  filterMenu,
  findByName,
  isFolder,
  nodePath,
  pathLabel,
  withinFilter,
} from './functions';
import { FileDialogFolder, FileDialogOpen, FileDialogSave, FileFilter } from './models';
import { FileDialogMode } from './types';

let nextFormId = 0;

/**
 * The dialog for opening files, saving one, or choosing a folder: folders in a tree on the
 * left, the chosen folder's files on the right, where it is above them,
 * and for saving a name field. Enter (or a double-click) on a file opens
 * it, or steps into it when it is a folder; Enter in the name field saves;
 * Escape or Cancel changes nothing. With `several`, more than one file can be
 * opened at once, and with `filters` a menu tells which kinds are shown.
 */
@Component({
  selector: 'rl-file-dialog',
  imports: [
    ReliefDialog,
    ReliefTree,
    ReliefFileList,
    ReliefScrollArea,
    ReliefTextField,
    ReliefButton,
    ReliefIcon,
    ReliefMenu,
    ReliefText,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': '_onEscape($event)' },
  templateUrl: './file-dialog.html',
  styleUrl: './file-dialog.css',
})
export class ReliefFileDialog {
  readonly open = model(false);
  readonly mode = input<FileDialogMode>('open');
  /** The dialog's title; what `mode` does by default, such as `Open`. */
  readonly title = input('');
  /** The label of the default button; a verb that fits `mode` by default. */
  readonly confirmLabel = input('');
  /** The folders, as a tree. */
  readonly folders = input<readonly TreeNode[]>([]);
  /** The files in each folder, by folder id. A file whose id is a folder's steps into it. */
  readonly files = input<Readonly<Record<string, readonly FileEntry[]>>>({});
  /** The folder being shown. */
  readonly folder = model('');
  /** The name to save under. */
  readonly name = model('');
  /** Lets more than one file be opened at once. */
  readonly several = input(false, { transform: booleanAttribute });
  /** The kinds of files to choose from; without any, all files are shown. */
  readonly filters = input<readonly FileFilter[]>([]);
  /** The id of the kind that is shown; the first one when it is empty. */
  readonly filter = model('');
  /** Width in tiles. */
  readonly width = input(360, { transform: numberAttribute });
  readonly opened = output<FileDialogOpen>();
  readonly saved = output<FileDialogSave>();
  readonly folderChosen = output<FileDialogFolder>();
  readonly cancelled = output<void>();

  private readonly nameField = viewChild(ReliefTextField);
  private readonly list = viewChild(ReliefFileList, { read: ElementRef });

  /** The buttons are outside the form, where the dialog keeps its actions on the screen. */
  protected readonly _formId = `rl-file-dialog-${nextFormId++}`;
  protected readonly _saving = computed(() => this.mode() === 'save');
  protected readonly _title = computed(() => this.title() || MODE_WORDS[this.mode()].title);
  protected readonly _confirmLabel = computed(
    () => this.confirmLabel() || MODE_WORDS[this.mode()].confirm,
  );
  protected readonly _several = computed(() => this.several() && this.mode() === 'open');
  protected readonly _filter = computed(
    () => this.filters().find(({ id }) => id === this.filter()) ?? this.filters()[0] ?? null,
  );
  protected readonly _filterMenu = computed(() =>
    filterMenu(this.filters(), this._filter()?.id ?? ''),
  );
  protected readonly _files = computed(() => {
    const isAFolder = (id: string) => isFolder(this.folders(), id);
    const files = this.files()[this.folder()] ?? [];
    if (this.mode() === 'folder') return files.filter(({ id }) => isAFolder(id));
    return withinFilter(files, this._filter(), isAFolder);
  });
  protected readonly _selected = linkedSignal(() => {
    this.folder();
    return '';
  });
  protected readonly _selection = linkedSignal<readonly string[]>(() => {
    this.folder();
    return [];
  });
  readonly #chosenFiles = computed(() =>
    this._files().filter(
      ({ id }) => this._selection().includes(id) && !isFolder(this.folders(), id),
    ),
  );
  readonly #selectedFile = computed(
    () => this._files().find((f) => f.id === this._selected()) ?? null,
  );
  readonly #trail = computed(() => nodePath(this.folders(), this.folder()));
  protected readonly _openBranches = computed(() => ancestorIds(this.folders(), this.folder()));
  protected readonly _folderLabel = computed(() => this.#trail().at(-1)?.label ?? 'Files');
  protected readonly _where = computed(() => pathLabel(this.#trail()));
  protected readonly _canConfirm = computed(() =>
    this.mode() === 'open'
      ? !!this.#selectedFile()
      : !!this.folder() && (!this._saving() || !!this.name().trim()),
  );

  protected _focusFirst(): void {
    if (this._saving()) {
      this.nameField()?.focus();
      return;
    }
    const list: HTMLElement | undefined = this.list()?.nativeElement;
    list?.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.focus();
  }

  protected _onFilter({ value }: MenuItem): void {
    this.filter.set(value ?? '');
  }

  protected _onSelect(id: string): void {
    this._selected.set(id);
    const file = this._files().find((f) => f.id === id);
    if (this._saving() && file && !isFolder(this.folders(), file.id)) this.name.set(file.name);
  }

  protected _onOpen(file: FileEntry): void {
    if (isFolder(this.folders(), file.id)) {
      this.folder.set(file.id);
      return;
    }
    this._selected.set(file.id);
    this._confirm();
  }

  protected _confirm(event?: Event): void {
    event?.preventDefault();
    if (!this._canConfirm()) return;
    if (this.mode() === 'folder') return this.#chooseFolder();
    const file = this.#selectedFile();
    const several = this.#chosenFiles();
    if (!this._saving() && !several.length && file && isFolder(this.folders(), file.id)) {
      this.folder.set(file.id);
      return;
    }
    const folder = this.folder();
    if (this._saving()) {
      const name = this.name().trim();
      this.saved.emit({
        folder,
        name,
        path: pathLabel(this.#trail(), name),
        replaces: findByName(this._files(), name),
      });
    } else if (file) {
      const files = this._several() && several.length ? several : [file];
      const all = files.map((one) => ({ file: one, path: pathLabel(this.#trail(), one.name) }));
      this.opened.emit({ ...all[0], folder, all });
    }
    this.#close(true);
  }

  /** The folder that is marked in the list, or the one that is shown. */
  #chooseFolder(): void {
    const folder = this.#selectedFile()?.id ?? this.folder();
    this.folderChosen.emit({ folder, path: pathLabel(nodePath(this.folders(), folder)) });
    this.#close(true);
  }

  protected _onEscape(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this._cancel();
  }

  protected _cancel(): void {
    this.#close(false);
  }

  protected _onOpenChange(open: boolean): void {
    if (!open && this.open()) this.#close(false);
  }

  #close(confirmed: boolean): void {
    this.open.set(false);
    if (!confirmed) this.cancelled.emit();
  }
}
