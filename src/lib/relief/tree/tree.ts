import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
import { ReliefDragDrop } from '../drag-drop/drag-drop';
import { ReliefDropTarget } from '../drag-drop/drop-target';
import { DragItem, DropEvent } from '../drag-drop/models';
import { MIN_WIDTH_TILES } from './constants';
import { flattenTree, focusableNodeId, treeCommand, withBranch } from './functions';
import { TreeDropEvent, TreeNode } from './models';
import { ReliefTreeRow } from './tree-row/tree-row';
import { TreeDropRule } from './types';

let nextTreeId = 0;
const takesNothing: TreeDropRule = () => false;

/**
 * A tree of folders and the things in them. A triangle opens and shuts a
 * branch; the selected row is inverted. Keys follow the tree pattern: up
 * and down move, right opens or steps in, left shuts or steps out. Give
 * it `dropAccepts` and its rows become drop targets for `[rlDraggable]`
 * items, reported by `dropped`.
 */
@Component({
  selector: 'div[rl-tree]',
  imports: [ReliefTreeRow, ReliefDropTarget],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tree',
    '[attr.aria-label]': 'label()',
    '(keydown)': '_onKey($event)',
  },
  templateUrl: './tree.html',
  styleUrl: './tree.css',
})
export class ReliefTree {
  readonly nodes = input<readonly TreeNode[]>([]);
  readonly selected = model('');
  readonly label = input('Folders');
  /** Branches open at first. */
  readonly open = input<readonly string[]>([]);
  readonly opened = output<TreeNode>();
  /** Which dragged items each node takes; none by default. */
  readonly dropAccepts = input<TreeDropRule>(takesNothing);
  /** An item was dropped on a node. */
  readonly dropped = output<TreeDropEvent>();

  protected readonly _rowElements = viewChildren<ReliefTreeRow, ElementRef<HTMLElement>>(
    ReliefTreeRow,
    { read: ElementRef },
  );

  readonly #toggled = signal<ReadonlySet<string> | null>(null);
  readonly #dragDrop = inject(ReliefDragDrop);
  readonly #dropPrefix = `rl-tree-${nextTreeId++}:`;
  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _expanded = computed(() => this.#toggled() ?? new Set(this.open()));
  protected readonly _rows = computed(() => flattenTree(this.nodes(), this._expanded()));
  protected readonly _focusId = computed(() => focusableNodeId(this._rows(), this.selected()));
  protected readonly _width = computed(() => Math.max(MIN_WIDTH_TILES, this.#space()[0]));
  /** Each row's drop rule, made once per node so the binding stays the same between checks. */
  protected readonly _dropRules = computed(() => {
    const accepts = this.dropAccepts();
    return new Map(
      this._rows().map(({ node }) => [node.id, (item: DragItem) => accepts(item, node)]),
    );
  });

  protected _dropId(node: TreeNode): string {
    return this.#dropPrefix + node.id;
  }

  protected _onDropped(node: TreeNode, event: DropEvent): void {
    this.dropped.emit({ item: event.item, node, mode: event.mode });
  }

  /** A keyboard drag focuses rows as drop targets; that visit must not change the selection. */
  protected _onRowFocus(id: string): void {
    if (!this.#dragDrop.drag()) this.selected.set(id);
  }

  protected _setBranch(id: string, open?: boolean): void {
    this.#toggled.set(withBranch(this._expanded(), id, open));
  }

  protected _onKey(event: KeyboardEvent): void {
    const rows = this._rows();
    const at = rows.findIndex((row) => row.node.id === this.selected());
    if (at < 0) return;
    const command = treeCommand(event.key, rows, at, this._expanded());
    if (!command) return;
    event.preventDefault();
    switch (command.kind) {
      case 'focus':
        this.selected.set(rows[command.index].node.id);
        queueMicrotask(() => this._rowElements()[command.index]?.nativeElement.focus());
        break;
      case 'expand':
        this._setBranch(command.id, command.open);
        break;
      case 'open':
        this.opened.emit(command.node);
        break;
    }
  }
}
