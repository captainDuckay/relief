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
import { fileDragItem, focusableFileId, navigatedIndex, sortFiles } from './functions';
import { FileEntry, FileSort } from './models';

/**
 * A list of files in columns. The headers sort (press again to reverse);
 * the selected row is inverted; arrow keys move, Enter or a double-click
 * opens. With `dragFiles`, each row can be dragged onto `[rlDropTarget]`s,
 * carrying its file as the drag item's `data`.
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
  readonly selected = model('');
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

  protected _onKey(event: KeyboardEvent): void {
    const files = this._sorted();
    const at = files.findIndex((file) => file.id === this.selected());
    if (event.key === 'Enter') {
      if (at < 0) return;
      event.preventDefault();
      this.opened.emit(files[at]);
      return;
    }
    const next = navigatedIndex(event.key, at, files.length);
    if (next === null) return;
    event.preventDefault();
    this.selected.set(files[next].id);
    this._rows()[next]?.nativeElement.focus();
  }
}
