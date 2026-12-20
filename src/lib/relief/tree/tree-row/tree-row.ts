import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { ROW_HEIGHT_TILES } from '../constants';
import { drawTreeRow, isOnDisclosure } from '../functions';
import { TreeRow } from '../models';

/** One node in a tree. A press on a branch's triangle opens or shuts it. */
@Component({
  selector: 'div[rl-tree-row]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'treeitem',
    '[attr.aria-level]': 'row().level + 1',
    '[attr.aria-expanded]': 'row().node.children ? expanded() : null',
    '[attr.aria-selected]': 'selected()',
    '[attr.tabindex]': 'focusable() ? 0 : -1',
    '[style.--rl-tree-row-height]': '_height',
    '(click)': '_onClick($event)',
  },
  templateUrl: './tree-row.html',
  styleUrl: './tree-row.css',
})
export class ReliefTreeRow {
  readonly row = input.required<TreeRow>();
  /** The row's width in tiles. */
  readonly width = input.required<number>();
  readonly expanded = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  /** Whether Tab lands on this row. */
  readonly focusable = input(false, { transform: booleanAttribute });
  /** The branch's triangle was pressed. */
  readonly toggled = output<void>();

  protected readonly _height = String(ROW_HEIGHT_TILES);
  protected readonly _tiles = viewChild.required(ReliefTiles);
  protected readonly _bitmap = computed(() =>
    drawTreeRow({
      row: this.row(),
      width: this.width(),
      expanded: this.expanded(),
      selected: this.selected(),
    }),
  );

  protected _onClick(event: MouseEvent): void {
    const { node, level } = this.row();
    if (node.children && isOnDisclosure(this._tiles().pixelAt(event).x, level)) {
      this.toggled.emit();
    }
  }
}
