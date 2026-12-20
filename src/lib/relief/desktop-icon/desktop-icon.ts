import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { BigIconName } from '../core/types';
import { ReliefInteraction } from '../core/interaction';
import { ReliefTiles } from '../tiles/tiles';
import { drawDesktopIcon } from './functions';

const RESTING_ELEVATION = 1.3;
const PRESSED_ELEVATION = 1;

/**
 * An icon on the desktop or in a folder: a 32-pixel picture with its name
 * beneath. Selected, the picture inverts inside its outline and the name
 * sits in a solid band. A double-click (or Enter) opens it.
 */
@Component({
  selector: 'button[rl-desktop-icon]',
  imports: [ReliefTiles],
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
  readonly label = input.required<string>();
  readonly selected = input(false, { transform: booleanAttribute });
  /** Double-clicked, or Enter pressed: open it. */
  readonly opened = output<void>();

  readonly #state = inject(ReliefInteraction);

  protected readonly _elevation = computed(() =>
    this.#state.pressed() ? PRESSED_ELEVATION : RESTING_ELEVATION,
  );

  protected readonly _bitmap = computed(() =>
    drawDesktopIcon({
      icon: this.icon(),
      label: this.label(),
      selected: this.selected(),
      focusVisible: this.#state.focusVisible(),
    }),
  );
}
