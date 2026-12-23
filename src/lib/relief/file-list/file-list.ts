import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefDraggable } from '../drag-drop/draggable';
import { MIN_WIDTH_TILES } from './constants';
import { ReliefFileListHeader } from './file-list-header/file-list-header';
import { ReliefFileRow } from './file-row/file-row';
import {
  fileDragItem,
  focusableFileId,
  navigatedIndex,
  rangeBetween,
  sortFiles,
  withToggled,
} from './functions';
import { FileEntry, FileSort } from './models';

/**
 * A list of files in columns. The headers sort (press again to reverse);
 * the selected row is inverted; arrow keys move, Enter or a double-click
 * opens. With `dragFiles`, each row can be dragged onto `[rlDropTarget]`s,
 * carrying its file as the drag item's `data`. With `multiple`, Ctrl or Cmd adds
 * a row to the `selection` and Shift takes all rows up to it, by click or key.
 */
@Component({
  selector: 'rl-file-list',
  imports: [ReliefFileListHeader, ReliefFileRow, ReliefDraggable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './file-list.html',
  styleUrl: './file-list.css',
})
export class ReliefFileList {
  readonly files = input<readonly FileEntry[]>([]);
  /** The row that was used last, which is the selected one unless `multiple`. */
  readonly selected = model('');
  /** Lets several rows be selected at once, in `selection`. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The selected rows with `multiple`, in the order they are shown. */
  readonly selection = model<readonly string[]>([]);
  readonly label = input('Files');
  readonly opened = output<FileEntry>();
  /** Lets each row be dragged, with a pointer or by Space from the keyboard. */
  readonly dragFiles = input(false, { transform: booleanAttribute });

  protected readonly _rows = viewChildren<ReliefFileRow, ElementRef<HTMLElement>>(ReliefFileRow, {
    read: ElementRef,
  });
  protected readonly _sort = signal<FileSort>({ column: 'name', descending: false });
  protected readonly _sorted = computed(() => sortFiles(this.files(), this._sort()));
  protected readonly _focusId = computed(() => focusableFileId(this._sorted(), this.selected()));
  /** One drag item per file, kept while the files stay, so a drag in progress knows its row. */
  protected readonly _dragItems = computed(
    () => new Map(this.files().map((file) => [file.id, fileDragItem(file)])),
  );

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  protected readonly _width = computed(() => Math.max(MIN_WIDTH_TILES, this.#space()[0]));

  readonly #ids = computed(() => this._sorted().map(({ id }) => id));
  /** Where a range starts. */
  #anchor = '';
  /** Selected by the press whose click is still to come. */
  #justSelected = '';

  protected _isSelected(id: string): boolean {
    return this.multiple() ? this.selection().includes(id) : id === this.selected();
  }

  protected _onClick(id: string, event: MouseEvent): void {
    this.selected.set(id);
    const adding = event.ctrlKey || event.metaKey;
    if (this.multiple() && !(adding && this.#justSelected === id)) this.#select(id, event);
    this.#justSelected = '';
  }

  protected _onFocus(id: string): void {
    this.selected.set(id);
    if (!this.multiple() || this.selection().length) return;
    this.#justSelected = id;
    this.#select(id);
  }

  #select(id: string, keys: Partial<Pick<MouseEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>> = {}) {
    const adds = keys.ctrlKey || keys.metaKey;
    if (keys.shiftKey) {
      this.selection.set(rangeBetween(this.#ids(), this.#anchor || id, id));
      return;
    }
    this.#anchor = id;
    const chosen = adds ? withToggled(this.selection(), id) : [id];
    this.selection.set(this.#ids().filter((known) => chosen.includes(known)));
  }

  protected _onKey(event: KeyboardEvent): void {
    this.#justSelected = '';
    const files = this._sorted();
    const at = files.findIndex((file) => file.id === this.selected());
    if (event.key === 'Enter') {
      if (at < 0) return;
      event.preventDefault();
      this.opened.emit(files[at]);
      return;
    }
    const adds = event.ctrlKey || event.metaKey;
    if (this.multiple() && adds && event.key === 'a') {
      event.preventDefault();
      this.selection.set(this.#ids());
      return;
    }
    if (this.multiple() && event.key === ' ' && at >= 0) {
      event.preventDefault();
      this.#select(files[at].id, { ctrlKey: true });
      return;
    }
    const next = navigatedIndex(event.key, at, files.length);
    if (next === null) return;
    event.preventDefault();
    this.selected.set(files[next].id);
    if (this.multiple() && !adds) this.#select(files[next].id, event);
    this._rows()[next]?.nativeElement.focus();
  }
}
