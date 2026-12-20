import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { drawDrawerHeading } from '../functions';

/** A section heading in an `nav[rl-nav-drawer]`, with a dotted rule above it when `ruled`. */
@Component({
  selector: 'h3[rl-nav-drawer-heading]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nav-drawer-heading.html',
  styleUrl: './nav-drawer-heading.css',
})
export class ReliefNavDrawerHeading {
  readonly text = input.required<string>();
  /** Width in tiles. */
  readonly width = input.required({ transform: numberAttribute });
  readonly ruled = input(false, { transform: booleanAttribute });

  protected readonly _bitmap = computed(() =>
    drawDrawerHeading(this.text(), this.width(), this.ruled()),
  );
}
