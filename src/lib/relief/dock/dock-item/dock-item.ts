import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { bigIcon } from '../../core/big-icons';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefTiles } from '../../tiles/tiles';
import { dockItemLabel, drawDockIcon, drawDockName } from '../functions';
import { DockItem } from '../models';

const RESTING_ELEVATION = 1.2;
const LIFTED_ELEVATION = 2.2;
const NAME_ELEVATION = 2;

/** One app in the dock. Lifted, it rises and shows its name above it. */
@Component({
  selector: 'button[rl-dock-item]',
  imports: [ReliefTiles, ReliefProgramPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[class.lifted]': 'lifted()',
    '[attr.aria-label]': '_label()',
  },
  templateUrl: './dock-item.html',
  styleUrl: './dock-item.css',
})
export class ReliefDockItem {
  readonly item = input.required<DockItem>();
  readonly lifted = input(false, { transform: booleanAttribute });

  protected readonly _nameElevation = NAME_ELEVATION;
  protected readonly _label = computed(() => dockItemLabel(this.item()));
  protected readonly _icon = computed(() => drawDockIcon(this.item()));
  protected readonly _fallback = computed(() => bigIcon(this.item().icon));
  protected readonly _name = computed(() => drawDockName(this.item().label));
  protected readonly _iconElevation = computed(() =>
    this.lifted() ? LIFTED_ELEVATION : RESTING_ELEVATION,
  );
}
