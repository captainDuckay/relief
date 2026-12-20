import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { IconName } from '../core/icons';
import { ReliefEnvironment } from '../core/environment';
import { ReliefInteraction } from '../core/interaction';
import { measureInTiles } from '../core/measure';
import { ReliefTiles } from '../tiles/tiles';
import { drawListItem, listItemHeight } from './functions';

const MIN_WIDTH = 20;

/**
 * A row in a list: an optional icon, a headline, optional supporting text and
 * something at the end, a chevron, an icon or a short value. It fills the
 * width it is given.
 */
@Component({
  selector: 'button[rl-list-item], a[rl-list-item]',
  imports: [ReliefTiles],
  hostDirectives: [ReliefInteraction],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.height]': '_height()',
    '[attr.aria-current]': 'selected() ? "true" : null',
  },
  templateUrl: './list-item.html',
  styleUrl: './list-item.css',
})
export class ReliefListItem {
  readonly headline = input.required<string>();
  readonly supporting = input('');
  readonly icon = input<IconName | null>(null);
  /** 'chevron', an icon name, or a short value shown at the end. */
  readonly trailing = input<string>('');
  readonly selected = input(false, { transform: booleanAttribute });
  readonly divider = input(false, { transform: booleanAttribute });

  readonly #interaction = inject(ReliefInteraction);
  readonly #size = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _height = computed(
    () => `calc(var(--rl-u) * ${listItemHeight(!!this.supporting())})`,
  );
  protected readonly _accessibleName = computed(() =>
    this.supporting() ? `${this.headline()}, ${this.supporting()}` : this.headline(),
  );

  protected readonly _bitmap = computed(() => {
    const [width] = this.#size();
    if (width < MIN_WIDTH) return null;
    return drawListItem({
      width,
      headline: this.headline(),
      supporting: this.supporting(),
      icon: this.icon(),
      trailing: this.trailing(),
      highlighted: this.selected() || this.#interaction.pressed(),
      hovered: this.#interaction.hovered(),
      focusVisible: this.#interaction.focusVisible(),
      divider: this.divider(),
    });
  });
}
