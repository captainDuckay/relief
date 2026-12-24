import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  signal,
} from '@angular/core';
import { ReliefTiles } from '../tiles/tiles';
import { loadingBitmap } from './functions';

const STEP_MS = 70;
const REDUCED_STEP_MS = STEP_MS * 6;
const ELEVATION = { free: 1.2, contained: 1.6 } as const;

/**
 * The loading indicator of Material 3 Expressive, in one bit: a shape that
 * turns and morphs from one soft polygon to the next. It moves in steps, a
 * tile at a time, like everything else. Contained, it is knocked out of a
 * solid disc.
 *
 * With reduced motion it holds one shape and turns slowly.
 */
@Component({
  selector: 'rl-loading',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    '[attr.aria-label]': 'label()',
    'aria-busy': 'true',
  },
  templateUrl: './loading.html',
  styleUrl: './loading.css',
})
export class ReliefLoading {
  readonly label = input('Loading');
  /** Knock the shape out of a solid disc. */
  readonly contained = input(false, { transform: booleanAttribute });
  /** Diameter in pixels. */
  readonly size = input(24);

  readonly #reduced =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly #tick = signal(0);
  readonly #ticking = effect((onCleanup) => {
    const timer = setInterval(
      () => this.#tick.update((t) => t + 1),
      this.#reduced ? REDUCED_STEP_MS : STEP_MS,
    );
    onCleanup(() => clearInterval(timer));
  });

  protected readonly _elevation = computed(() =>
    this.contained() ? ELEVATION.contained : ELEVATION.free,
  );

  protected readonly _bitmap = computed(() =>
    loadingBitmap(this.size(), this.contained(), this.#tick(), this.#reduced),
  );
}
