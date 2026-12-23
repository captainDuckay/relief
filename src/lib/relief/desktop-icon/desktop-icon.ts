import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import { bigIcon } from '../core/big-icons';
import { BigIconName } from '../core/types';
import { ReliefInteraction } from '../core/interaction';
import { ReliefProgramPicture } from '../program-picture/program-picture';
import { ReliefTiles } from '../tiles/tiles';
import { drawDesktopIcon } from './functions';

const RESTING_ELEVATION = 1.3;
const PRESSED_ELEVATION = 1;

/**
 * An icon on the desktop or in a folder: a 32-pixel picture with its name
 * beneath. Selected, the picture inverts inside its outline and the name
 * sits in a solid band. A double-click (or Enter) opens it. A program's own
 * `picture` is never changed: selected, only its name inverts.
 */
@Component({
  selector: 'button[rl-desktop-icon]',
  imports: [ReliefTiles, ReliefProgramPicture],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'selected()',
    '(dblclick)': 'opened.emit()',
    '(keydown.enter)': 'opened.emit()',
  },
  templateUrl: './desktop-icon.html',
  styleUrl: './desktop-icon.css',
})
export class ReliefDesktopIcon {
  readonly icon = input.required<BigIconName>();
  /** The address of a program's own icon, shown as it is in place of `icon`. */
  readonly picture = input<string | undefined>(undefined);
  readonly label = input.required<string>();
  /** The most lines the name may take before it is cut. */
  readonly labelLines = input(1, { transform: numberAttribute });
  readonly selected = input(false, { transform: booleanAttribute });
  /** Double-clicked, or Enter pressed: open it. */
  readonly opened = output<void>();

  readonly #state = inject(ReliefInteraction);

  protected readonly _elevation = computed(() =>
    this.#state.pressed() ? PRESSED_ELEVATION : RESTING_ELEVATION,
  );

  protected readonly _fallback = computed(() => bigIcon(this.icon(), this.selected()));
  protected readonly _bitmap = computed(() =>
    drawDesktopIcon({
      icon: this.picture() ? null : this.icon(),
      label: this.label(),
      labelLines: this.labelLines(),
      selected: this.selected(),
      focusVisible: this.#state.focusVisible(),
    }),
  );
}
