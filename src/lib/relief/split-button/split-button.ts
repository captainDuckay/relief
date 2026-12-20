import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ELEVATED_ELEVATION } from '../button/constants';
import { ButtonSize } from '../button/types';
import { IconName } from '../core/icons';
import { ReliefInteraction } from '../core/interaction';
import { MENU_DISMISSAL_REFOCUSES } from '../menu/constants';
import { moveMenuIndex } from '../menu/functions';
import { ReliefMenuPanel } from '../menu/menu-panel/menu-panel';
import { MenuItem } from '../menu/models';
import { MenuDismissal, MenuMove } from '../menu/types';
import { ReliefTiles } from '../tiles/tiles';
import { drawLeadHalf, drawMoreHalf } from './functions';
import { SplitHalfState } from './models';
import { SplitButtonVariant } from './types';

const PANEL_ELEVATION = 1.6;
const PANEL_REVEAL_MS = 220;
const TRIGGER_KEY_MOVES = new Map<string, MenuMove>([
  ['ArrowDown', 'first'],
  ['ArrowUp', 'last'],
]);

/**
 * A split button: the common action, and beside it a chevron for the
 * others. The two halves sit two pixels apart with tight inner corners;
 * opening the menu rounds the chevron's half into a pill and turns the
 * chevron over.
 */
@Component({
  selector: 'rl-split-button',
  imports: [ReliefTiles, ReliefInteraction, ReliefMenuPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.disabled]': 'disabled()',
    '(document:pointerdown)': '_onDocumentPointer($event)',
  },
  templateUrl: './split-button.html',
  styleUrl: './split-button.css',
})
export class ReliefSplitButton {
  readonly label = input.required<string>();
  readonly icon = input<IconName | null>(null);
  /** The accessible name of the chevron half. */
  readonly moreLabel = input('More options');
  readonly items = input<readonly MenuItem[]>([]);
  readonly variant = input<SplitButtonVariant>('filled');
  readonly size = input<ButtonSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The leading half was pressed. */
  readonly activated = output<void>();
  /** An item of the menu was chosen. */
  readonly selected = output<MenuItem>();

  protected readonly _open = signal(false);
  protected readonly _leadState = viewChild.required<ReliefInteraction>('leadState');
  protected readonly _moreState = viewChild.required<ReliefInteraction>('moreState');
  protected readonly _trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  protected readonly _panel = viewChild(ReliefMenuPanel);
  protected readonly _panelElevation = PANEL_ELEVATION;
  protected readonly _panelRevealMs = PANEL_REVEAL_MS;
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly _elevation = computed(() =>
    this.variant() === 'elevated' ? ELEVATED_ELEVATION : 1,
  );

  protected readonly _leadBitmap = computed(() =>
    drawLeadHalf({
      ...this.#halfState(this._leadState()),
      label: this.label(),
      icon: this.icon(),
    }),
  );

  protected readonly _moreBitmap = computed(() =>
    drawMoreHalf({ ...this.#halfState(this._moreState()), open: this._open() }),
  );

  protected _toggle(): void {
    if (this._open()) this.#close(false);
    else this.#show(-1);
  }

  protected _onTriggerKey(event: KeyboardEvent): void {
    const move = TRIGGER_KEY_MOVES.get(event.key);
    if (!move) return;
    event.preventDefault();
    this.#show(moveMenuIndex(this.items(), -1, move));
  }

  protected _onChosen(item: MenuItem): void {
    this.selected.emit(item);
    this.#close(true);
  }

  protected _onDismissed(dismissal: MenuDismissal): void {
    this.#close(MENU_DISMISSAL_REFOCUSES[dismissal]);
  }

  protected _onDocumentPointer(event: PointerEvent): void {
    if (this._open() && !this.#host.contains(event.target as Node)) this.#close(false);
  }

  #halfState(state: ReliefInteraction): SplitHalfState {
    return {
      variant: this.variant(),
      size: this.size(),
      pressed: state.pressed(),
      hovered: state.hovered(),
      focusVisible: state.focusVisible(),
      disabled: this.disabled(),
    };
  }

  #show(focusIndex: number): void {
    this._open.set(true);
    if (focusIndex >= 0) requestAnimationFrame(() => this._panel()?.focusItem(focusIndex));
  }

  #close(refocus: boolean): void {
    this._open.set(false);
    if (refocus) this._trigger().nativeElement.focus({ preventScroll: true });
  }
}
