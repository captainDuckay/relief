import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { IconName } from '../../core/icons';
import { ReliefInteraction } from '../../core/interaction';
import { drawMenuTrigger } from '../../menu/functions';
import { ICON_SIZE } from '../../core/constants';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefTiles } from '../../tiles/tiles';

/**
 * A button in the menu bar that opens something other than a menu, such as a
 * popover under the clock. It looks like the menus beside it. With a
 * `picture` it is a program's own icon, and `label` is only read aloud.
 */
@Component({
  selector: 'button[rl-menu-bar-button]',
  imports: [ReliefTiles, ReliefProgramPicture],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { type: 'button', '[attr.aria-label]': 'name() || label()' },
  templateUrl: './menu-bar-button.html',
  styleUrl: './menu-bar-button.css',
})
export class ReliefMenuBarButton {
  readonly label = input.required<string>();
  /** Read aloud in place of the label. It should contain it. */
  readonly name = input('');
  readonly icon = input<IconName | null>(null);
  /** The address of a program's own icon, shown as it is in place of the label. */
  readonly picture = input('');
  /** Something wants to be looked at. */
  readonly marked = input(false, { transform: booleanAttribute });
  /** What it opens is open. */
  readonly open = input(false, { transform: booleanAttribute });

  readonly #state = inject(ReliefInteraction);

  protected readonly _pictureSize = ICON_SIZE;
  protected readonly _bitmap = computed(() =>
    drawMenuTrigger({
      label: this.label(),
      icon: this.icon(),
      pictured: !!this.picture(),
      marked: this.marked(),
      variant: 'bar',
      open: this.open(),
      pressed: this.#state.pressed(),
      focusVisible: this.#state.focusVisible(),
      disabled: false,
    }),
  );
}
