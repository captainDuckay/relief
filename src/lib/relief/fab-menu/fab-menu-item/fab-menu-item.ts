import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { RISE_STAGGER_MS } from '../constants';
import { drawFabMenuItem } from '../functions';
import { FabMenuItem } from '../models';

const ITEM_ELEVATION = 1.8;
const REVEAL_MS = 200;

/** One action of a FAB menu's stack: a pill that rises in after the one below it. */
@Component({
  selector: 'button[rl-fab-menu-item]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    role: 'menuitem',
    tabindex: '-1',
    '[style.animation-delay.ms]': '_delayMs()',
  },
  templateUrl: './fab-menu-item.html',
  styleUrl: './fab-menu-item.css',
})
export class ReliefFabMenuItem {
  readonly item = input.required<FabMenuItem>();
  /** Under the pointer or keyboard: drawn solid. */
  readonly active = input(false);
  /** Places above the bottom of the stack; the higher, the later it rises. */
  readonly rise = input(0);

  protected readonly _elevation = ITEM_ELEVATION;
  protected readonly _revealMs = REVEAL_MS;
  protected readonly _delayMs = computed(() => this.rise() * RISE_STAGGER_MS);
  protected readonly _bitmap = computed(() => drawFabMenuItem(this.item(), this.active()));
}
