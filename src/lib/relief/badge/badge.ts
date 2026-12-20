import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReliefTiles } from '../tiles/tiles';
import { badgeText, drawBadge } from './functions';

const BADGE_ELEVATION = 1.3;

/**
 * A count or a dot pinned to the corner of its content. Counts use Relief
 * Micro, the 3 × 5 digit face, knocked out of a solid pill.
 */
@Component({
  selector: 'rl-badge',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badge.html',
  styleUrl: './badge.css',
})
export class ReliefBadge {
  /** A number to show, 0 to hide it, or null for a plain dot. */
  readonly count = input<number | null>(null);
  readonly max = input(99);
  /** What the badge means, for screen readers, such as "3 unread". */
  readonly label = input('');

  protected readonly _elevation = BADGE_ELEVATION;
  protected readonly _text = computed(() => badgeText(this.count(), this.max()));
  protected readonly _description = computed(() => this.label() || this._text());
  protected readonly _bitmap = computed(() =>
    this.count() === 0 ? null : drawBadge(this._text()),
  );
}
