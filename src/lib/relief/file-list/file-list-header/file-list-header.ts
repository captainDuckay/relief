import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { HEADER_HEIGHT_TILES } from '../constants';
import { drawFileListHeader, sortLabel, toggledSort, visibleColumns } from '../functions';
import { FileColumn, FileSort } from '../models';
import { FileColumnId } from '../types';

/** The column headers of a file list. Pressing one sorts by it; pressing it again reverses. */
@Component({
  selector: 'rl-file-list-header',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--rl-file-list-header-height]': '_height' },
  templateUrl: './file-list-header.html',
  styleUrl: './file-list-header.css',
})
export class ReliefFileListHeader {
  /** The list's width in tiles. */
  readonly width = input.required<number>();
  readonly sort = model.required<FileSort>();

  protected readonly _height = String(HEADER_HEIGHT_TILES);
  protected readonly _columns = computed(() => visibleColumns(this.width()));
  protected readonly _bitmap = computed(() =>
    drawFileListHeader(this.width(), this._columns(), this.sort()),
  );

  protected _sortLabel(column: FileColumn): string {
    return sortLabel(column, this.sort());
  }

  protected _sortBy(column: FileColumnId): void {
    this.sort.update((sort) => toggledSort(sort, column));
  }
}
