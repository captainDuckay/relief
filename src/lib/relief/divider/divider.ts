import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefTiles } from '../tiles/tiles';
import { dividerBitmap } from './functions';
import { DividerVariant } from './types';

/** A horizontal rule that fills the width it is given. */
@Component({
  selector: 'rl-divider',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './divider.html',
  styleUrl: './divider.css',
  host: { role: 'separator' },
})
export class ReliefDivider {
  readonly variant = input<DividerVariant>('solid');

  readonly #size = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _bitmap = computed(() => {
    const [width] = this.#size();
    return width > 0 ? dividerBitmap(width, this.variant()) : null;
  });
}
