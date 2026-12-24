import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { paperClip } from '../core/paper';
import { RevealDirection } from '../core/types';
import { ReliefTiles } from '../tiles/tiles';
import { CARD_TITLE_BAR_HEIGHT } from './constants';
import { drawCardFrame } from './functions';
import { CardVariant } from './types';

const MIN_SIZE = 8;
const TITLE_TO_BODY_GAP = 7;

const ELEVATION: Record<CardVariant, number> = {
  window: 1,
  outlined: 1,
  filled: 1,
  elevated: 2,
  modal: 2,
  sheet: 2,
  'side-sheet': 2,
  drawer: 2,
};

/**
 * A container drawn in tiles around ordinary content. It fills the width it
 * is given and grows with its content, always to a whole number of tiles.
 *
 * - `window`: a title bar with a close box and a hard one-pixel drop shadow
 * - `outlined`, `elevated`, `filled`: rounded frames for grouping
 * - `modal`: the double frame of a dialog
 * - `sheet`, `side-sheet`, `drawer`: a panel that runs off the bottom, end
 *   or start edge; the bottom one has a grip to drag it by
 */
@Component({
  selector: 'rl-card',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-variant]': 'variant()',
    '[class.opaque]': 'opaque() && !_round()',
    '[class.titled]': '!!title()',
    '[attr.role]': 'title() ? "group" : null',
    '[attr.aria-label]': 'title() || null',
    '[style.--rl-card-window-top]': '_titledWindowTop',
  },
  templateUrl: './card.html',
  styleUrl: './card.css',
})
export class ReliefCard {
  readonly title = input('');
  readonly variant = input<CardVariant>('outlined');
  /** Paint the plane's paper behind the card, so it hides what is under it. */
  readonly opaque = input(false, { transform: booleanAttribute });
  readonly closable = input(false, { transform: booleanAttribute });
  readonly reveal = input<RevealDirection>('none');
  readonly revealDuration = input(900, { transform: numberAttribute });
  readonly closed = output<void>();

  protected readonly _titledWindowTop = String(CARD_TITLE_BAR_HEIGHT + TITLE_TO_BODY_GAP);
  protected readonly _tiles = viewChild(ReliefTiles);
  protected readonly _elevation = computed(() => ELEVATION[this.variant()]);

  readonly #size = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _bitmap = computed(() => {
    const [width, height] = this.#size();
    if (width < MIN_SIZE || height < MIN_SIZE) return null;
    return drawCardFrame({
      variant: this.variant(),
      width,
      height,
      title: this.title(),
      closable: this.closable(),
    });
  });

  /** Paper under a round frame is cut to it, so that no corner of it shows on another tone. */
  protected readonly _round = computed(() => this.variant() === 'elevated');
  protected readonly _paperClip = computed(() =>
    this.opaque() && this._round() ? paperClip(this._bitmap()) : null,
  );

  /** Plays the frame's arrival again, for example each time a dialog opens. */
  replay(): void {
    this._tiles()?.replay();
  }
}
