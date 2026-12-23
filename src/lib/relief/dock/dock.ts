import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ReliefToolbar } from '../toolbar/toolbar';
import { ReliefDockItem } from './dock-item/dock-item';
import { DockItem } from './models';

const NONE = -1;

/**
 * The dock: the apps you keep at hand, on a floating shelf. The one under
 * the pointer or keyboard rises a few tiles and shows its name; apps that
 * are running have a dot beneath them, and one that asks for attention a bar.
 * A program with a `picture` of its own shows that picture, unchanged.
 */
@Component({
  selector: 'rl-dock',
  imports: [ReliefToolbar, ReliefDockItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dock.html',
  styleUrl: './dock.css',
})
export class ReliefDock {
  readonly items = input<readonly DockItem[]>([]);
  readonly label = input('Dock');
  readonly launched = output<DockItem>();

  protected readonly _none = NONE;
  protected readonly _hovered = signal(NONE);
  protected readonly _focused = signal(NONE);
  protected readonly _lifted = computed(() =>
    this._hovered() !== NONE ? this._hovered() : this._focused(),
  );
}
