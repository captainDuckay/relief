import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { ReliefDivider } from '../divider/divider';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { TopAppBarVariant } from './types';

const INITIAL_PITCH_PX = 3;

/**
 * The bar at the top of a screen: a leading button, a title and actions.
 *
 * The large variant shows how Relief makes things bigger: the title is not
 * set larger, it moves onto a closer plane, so its tiles grow and its
 * shapes stay exactly the same.
 */
@Component({
  selector: 'header[rl-top-app-bar]',
  imports: [ReliefText, ReliefSurface, ReliefDivider],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-variant]': 'variant()' },
  templateUrl: './top-app-bar.html',
  styleUrl: './top-app-bar.css',
})
export class ReliefTopAppBar {
  readonly title = input('');
  readonly variant = input<TopAppBarVariant>('small');
  /** How much closer the large title's plane is: its pitch as a multiple of the bar's. */
  readonly depth = input(2, { transform: numberAttribute });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);
  readonly #basePitch = signal(INITIAL_PITCH_PX);

  protected readonly _largePitch = computed(() => Math.round(this.#basePitch() * this.depth()));

  readonly #readBasePitch = afterRenderEffect(() => {
    this.#env.version();
    const parent = this.#host.parentElement;
    if (!parent) return;
    this.#basePitch.set(tileGeometry(readPitch(parent), this.#env.devicePixelRatio()).cssTile);
  });
}
