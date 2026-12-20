import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  model,
} from '@angular/core';
import {
  DragItem,
  DropEvent,
  ReliefDesktopIcon,
  ReliefDraggable,
  ReliefDropTarget,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { DOCUMENTS_ID, HD_ID, HD_LABEL, TRASH_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { bigIconFor, desktopDragItem } from '../files/functions';
import { DesktopFile } from '../files/models';
import { Launcher } from '../launcher/launcher';
import { DesktopSession } from '../session/desktop-session';

@Component({
  selector: 'app-desktop-icons',
  imports: [ReliefDesktopIcon, ReliefDraggable, ReliefDropTarget],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-icons.html',
  styleUrl: './desktop-icons.css',
})
export class DesktopIcons {
  readonly selected = model('');

  readonly #files = inject(FileSystem);
  readonly #session = inject(DesktopSession);
  readonly #commands = inject(DesktopCommands);
  protected readonly _launcher = inject(Launcher);

  protected readonly _ids = {
    hd: HD_ID,
    documents: DOCUMENTS_ID,
    trash: TRASH_ID,
  };
  protected readonly _hdLabel = HD_LABEL;
  protected readonly _desktop = this.#files.desktop;
  protected readonly _trashFull = this.#files.trashFull;
  protected readonly _dragItems = computed(
    () =>
      new Map(this._desktop().map((file) => [file.id, desktopDragItem(file)])),
  );
  protected readonly _bigIcon = bigIconFor;
  protected readonly _accepts = {
    hd: (item: DragItem) => this.#files.canMove(item.id, HD_ID),
    documents: (item: DragItem) => this.#files.canMove(item.id, DOCUMENTS_ID),
    trash: (item: DragItem) => this.#files.canMove(item.id, TRASH_ID),
  };

  protected _dragItem(file: DesktopFile): DragItem {
    return this._dragItems().get(file.id)!;
  }

  protected _openDocuments(): void {
    this.#session.open('documents');
  }

  protected _onDropped({ item, target }: DropEvent): void {
    this.#commands.moveFile(item.id, target);
  }
}
