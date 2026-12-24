import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { TreeNode } from '../tree/models';
import { ReliefTree } from '../tree/tree';
import { ancestorIds, findByName, isFolder, nodePath, pathLabel } from './functions';
import { FileDialogOpen, FileDialogSave } from './models';
import { FileDialogMode } from './types';

let nextFormId = 0;

/**
 * The dialog for opening a file or saving one: folders in a tree on the
 * left, the chosen folder's files on the right, where it is above them,
 * and for saving a name field. Enter (or a double-click) on a file opens
 * it, or steps into it when it is a folder; Enter in the name field saves;
 * Escape or Cancel changes nothing.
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
  /** The dialog's title; `Open` or `Save As` by default. */
  readonly title = input('');
  /** The label of the default button; `Open` or `Save` by default. */
  readonly confirmLabel = input('');
  /** The folders, as a tree. */
  readonly folders = input<readonly TreeNode[]>([]);
  /** The files in each folder, by folder id. A file whose id is a folder's steps into it. */
  readonly files = input<Readonly<Record<string, readonly FileEntry[]>>>({});
  /** The folder being shown. */
  readonly folder = model('');
  /** The name to save under. */
  readonly name = model('');
  /** Width in tiles. */
  readonly width = input(360, { transform: numberAttribute });
  readonly opened = output<FileDialogOpen>();
  readonly saved = output<FileDialogSave>();
  readonly cancelled = output<void>();

  private readonly nameField = viewChild(ReliefTextField);
  private readonly list = viewChild(ReliefFileList, { read: ElementRef });

  /** The buttons are outside the form, where the dialog keeps its actions on the screen. */
  protected readonly _formId = `rl-file-dialog-${nextFormId++}`;
  protected readonly _saving = computed(() => this.mode() === 'save');
  protected readonly _title = computed(() => this.title() || (this._saving() ? 'Save As' : 'Open'));
  protected readonly _confirmLabel = computed(
    () => this.confirmLabel() || (this._saving() ? 'Save' : 'Open'),
  );
  protected readonly _files = computed(() => this.files()[this.folder()] ?? []);
  protected readonly _selected = linkedSignal(() => {
    this.folder();
    return '';
  });
  readonly #selectedFile = computed(
    () => this._files().find((f) => f.id === this._selected()) ?? null,
  );
  readonly #trail = computed(() => nodePath(this.folders(), this.folder()));
  protected readonly _openBranches = computed(() => ancestorIds(this.folders(), this.folder()));
  protected readonly _folderLabel = computed(() => this.#trail().at(-1)?.label ?? 'Files');
  protected readonly _where = computed(() => pathLabel(this.#trail()));
  protected readonly _canConfirm = computed(() =>
    this._saving() ? !!this.name().trim() && !!this.folder() : !!this.#selectedFile(),
  );

  protected _focusFirst(): void {
    if (this._saving()) {
      this.nameField()?.focus();
      return;
    }
    const list: HTMLElement | undefined = this.list()?.nativeElement;
    list?.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.focus();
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
    const file = this.#selectedFile();
    if (!this._saving() && file && isFolder(this.folders(), file.id)) {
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
      this.opened.emit({ folder, file, path: pathLabel(this.#trail(), file.name) });
    }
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
