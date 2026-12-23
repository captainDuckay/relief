import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import { bigIcon } from '../../core/big-icons';
import { ReliefInteraction } from '../../core/interaction';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefTiles } from '../../tiles/tiles';
import {
  CARD_BAR_TILES,
  CARD_HEIGHT_TILES,
  CARD_WIDTH_TILES,
  CLOSE_BOX_INSET_TILES,
  CLOSE_BOX_TILES,
} from '../constants';
import { cardPicture, drawWindowCard } from '../functions';
import { OverviewWindow } from '../models';

/**
 * One window in the overview. The empty element marked `data-surface-preview`
 * covers what is in it, for a computer that can draw the window itself there;
 * until then the program's picture shows.
 */
@Component({
  selector: 'rl-window-card',
  imports: [ReliefTiles, ReliefInteraction, ReliefProgramPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--rl-card-width]': '_size.width',
    '[style.--rl-card-height]': '_size.height',
    '[style.--rl-card-bar]': '_size.bar',
    '[style.--rl-close-reach]': '_size.close',
    '[style.--rl-picture-x]': '_picture.x',
    '[style.--rl-picture-y]': '_picture.y',
  },
  templateUrl: './window-card.html',
  styleUrl: './window-card.css',
})
export class ReliefWindowCard {
  readonly window = input.required<OverviewWindow>();
  readonly chosen = output<void>();
  readonly closed = output<void>();

  protected readonly _size = {
    width: CARD_WIDTH_TILES,
    height: CARD_HEIGHT_TILES,
    bar: CARD_BAR_TILES,
    close: CLOSE_BOX_TILES + 2 * CLOSE_BOX_INSET_TILES,
  };
  protected readonly _picture = cardPicture();
  protected readonly _state = viewChild.required<ReliefInteraction>('state');
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('go');

  protected readonly _fallback = computed(() => bigIcon(this.window().icon, false));
  protected readonly _bitmap = computed(() => {
    const { icon, picture, label } = this.window();
    const state = this._state();
    return drawWindowCard({
      icon: picture ? null : icon,
      label,
      chosen: state.focusVisible() || state.hovered(),
    });
  });

  focus(): void {
    this.button().nativeElement.focus();
  }
}
