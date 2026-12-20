import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import {
  FileEntry,
  MenuItem,
  ReliefContextMenu,
  ReliefFileList,
  ReliefScrollArea,
  ReliefText,
  ReliefTree,
  TreeDropEvent,
  TreeDropRule,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { CommandId } from '../commands/types';
import { DOCUMENTS_ID, HD_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { itemCount } from '../files/functions';
import { FinderToolbar } from '../finder-toolbar/finder-toolbar';
import { Launcher } from '../launcher/launcher';

const openBranches = [HD_ID, DOCUMENTS_ID];

@Component({
  selector: 'app-finder',
  imports: [
    FinderToolbar,
    ReliefScrollArea,
    ReliefTree,
    ReliefFileList,
    ReliefContextMenu,
    ReliefText,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './finder.html',
  styleUrl: './finder.css',
})
export class Finder {
  protected readonly _files = inject(FileSystem);
  protected readonly _commands = inject(DesktopCommands);
  readonly #launcher = inject(Launcher);

  protected readonly _openBranches = openBranches;
  protected readonly _status = computed(
    () => `${itemCount(this._files.shown().length)} · 40 MB available`,
  );
  protected readonly _dropAccepts: TreeDropRule = (item, node) =>
    this._files.canMove(item.id, node.id);

  protected _open(entry: FileEntry): void {
    const file = this._files.find(entry.id);
    if (file) this.#launcher.openFile(file);
  }

  protected _onDropped({ item, node }: TreeDropEvent): void {
    this._commands.moveFile(item.id, node.id);
  }

  protected _onFileMenu(item: MenuItem): void {
    this._commands.run(item.value as CommandId);
  }
}
