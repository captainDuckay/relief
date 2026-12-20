import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  DragItem,
  DropEvent,
  ReliefDesktopIcon,
  ReliefDraggable,
  ReliefDropTarget,
  ReliefScrollArea,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { DOCUMENTS_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { bigIconFor, desktopDragItem } from '../files/functions';
import { DesktopFile } from '../files/models';
import { Launcher } from '../launcher/launcher';

@Component({
  selector: 'app-documents',
  imports: [
    ReliefScrollArea,
    ReliefDesktopIcon,
    ReliefDraggable,
    ReliefDropTarget,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './documents.html',
  styleUrl: './documents.css',
})
export class Documents {
  readonly #files = inject(FileSystem);
  readonly #commands = inject(DesktopCommands);
  protected readonly _launcher = inject(Launcher);

  protected readonly _folder = DOCUMENTS_ID;
  protected readonly _documents = this.#files.documents;
  protected readonly _dragItems = computed(
    () =>
      new Map(
        this._documents().map((file) => [file.id, desktopDragItem(file)]),
      ),
  );
  protected readonly _selected = signal('');
  protected readonly _bigIcon = bigIconFor;
  protected readonly _accepts = (item: DragItem): boolean =>
    this.#files.canMove(item.id, DOCUMENTS_ID);

  protected _dragItem(file: DesktopFile): DragItem {
    return this._dragItems().get(file.id)!;
  }

  protected _onDropped({ item }: DropEvent): void {
    this.#commands.moveFile(item.id, DOCUMENTS_ID);
  }
}
