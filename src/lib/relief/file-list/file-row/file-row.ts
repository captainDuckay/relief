import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { ROW_HEIGHT_TILES } from '../constants';
import { drawFileRow, fileDescription } from '../functions';
import { FileEntry } from '../models';

/** One file in a file list: an option showing its icon, name, kind and size. */
@Component({
  selector: 'div[rl-file-row]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'option',
    '[attr.aria-selected]': 'selected()',
    '[attr.tabindex]': 'focusable() ? 0 : -1',
    '[style.--rl-file-row-height]': '_height',
  },
  templateUrl: './file-row.html',
  styleUrl: './file-row.css',
})
export class ReliefFileRow {
  readonly file = input.required<FileEntry>();
  /** The row's width in tiles. */
  readonly width = input.required<number>();
  readonly selected = input(false, { transform: booleanAttribute });
  /** Whether Tab lands on this row. */
  readonly focusable = input(false, { transform: booleanAttribute });

  protected readonly _height = String(ROW_HEIGHT_TILES);
  protected readonly _description = computed(() => fileDescription(this.file()));
  protected readonly _bitmap = computed(() =>
    drawFileRow(this.file(), this.width(), this.selected()),
  );
}
