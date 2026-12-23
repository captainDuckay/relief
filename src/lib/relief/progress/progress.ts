import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { lessMotion } from '../core/motion';
import { ReliefTiles } from '../tiles/tiles';
import { circularProgressBitmap, linearProgressBitmap } from './functions';
import { ProgressType } from './types';

/** Indeterminate progress steps, it never glides: 11 steps a second. */
const STEP_MS = 90;
const MIN_FILL_LENGTH = 16;

/**
 * Progress, determinate or not. Indeterminate progress advances in visible
 * steps, like a clock's second hand, instead of a smooth sweep.
 */
@Component({
  selector: 'rl-progress',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    '[class.fill]': 'type() === "linear" && length() === 0',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': '100',
    '[attr.aria-valuenow]': '_percent()',
  },
  templateUrl: './progress.html',
  styleUrl: './progress.css',
})
export class ReliefProgress {
  readonly type = input<ProgressType>('linear');
  /** 0 to 1, or null while the amount of work is unknown. */
  readonly value = input<number | null>(null);
  /** Length of a linear bar, in tiles, or 0 to fill the space it is given. */
  readonly length = input(120, { transform: numberAttribute });
  readonly label = input('');

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  readonly #tick = signal(0);
  readonly #ticking = effect((onCleanup) => {
    if (this.value() !== null) return;
    if (lessMotion()) return;
    const timer = setInterval(() => this.#tick.update((t) => t + 1), STEP_MS);
    onCleanup(() => clearInterval(timer));
  });

  protected readonly _percent = computed(() => {
    const value = this.value();
    return value === null ? null : Math.round(value * 100);
  });

  readonly #barLength = computed(() =>
    this.length() > 0 ? this.length() : Math.max(MIN_FILL_LENGTH, this.#space()[0]),
  );

  protected readonly _bitmap = computed(() =>
    this.type() === 'circular'
      ? circularProgressBitmap(this.value(), this.#tick())
      : linearProgressBitmap(this.#barLength(), this.value(), this.#tick()),
  );
}
