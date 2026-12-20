import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { magnify } from '../core/functions';
import { IconName, icon } from '../core/icons';
import { ReliefTiles } from '../tiles/tiles';

/** A Relief icon, painted as tiles. Decorative unless given a label. */
@Component({
  selector: 'rl-icon',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon.html',
  styleUrl: './icon.css',
  host: {
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class ReliefIcon {
  readonly name = input.required<IconName>();
  readonly label = input('');
  /** Integer magnification. */
  readonly magnify = input(1, { transform: numberAttribute });
  readonly elevation = input(1, { transform: numberAttribute });

  protected readonly _bitmap = computed(() => magnify(icon(this.name()), this.magnify()));
}
