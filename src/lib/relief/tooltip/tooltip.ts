import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { ReliefTiles } from '../tiles/tiles';
import { drawTooltip } from './functions';
import { TooltipAlign } from './types';

const HOVER_DELAY_MS = 450;
const REVEAL_MS = 200;
const BUBBLE_ELEVATION = 1.6;
const DEFAULT_ANCHOR_WIDTH = 24;
const FOCUSABLE = 'button, a, input, [tabindex]';

let nextTooltipId = 0;

/**
 * A short label that appears above its content on hover or keyboard focus:
 * the text knocked out of a solid block, with a three-pixel point.
 */
@Component({
  selector: 'rl-tooltip',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerenter)': '_show(_hoverDelayMs)',
    '(pointerleave)': '_hide()',
    '(focusin)': '_onFocus($event)',
    '(focusout)': '_hide()',
    '(keydown.escape)': '_hide()',
  },
  templateUrl: './tooltip.html',
  styleUrl: './tooltip.css',
})
export class ReliefTooltip {
  readonly text = input.required<string>();
  /** Which edge of the content the bubble lines up with. Use end near a right edge. */
  readonly align = input<TooltipAlign>('center');

  protected readonly _id = `rl-tooltip-${nextTooltipId++}`;
  protected readonly _hoverDelayMs = HOVER_DELAY_MS;
  protected readonly _revealMs = REVEAL_MS;
  protected readonly _elevation = BUBBLE_ELEVATION;
  protected readonly _open = signal(false);
  readonly #anchorWidth = signal(DEFAULT_ANCHOR_WIDTH);
  #timer: ReturnType<typeof setTimeout> | undefined;
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #env = inject(ReliefEnvironment);

  readonly #describeContent = afterNextRender(() => {
    this.#host.querySelector(FOCUSABLE)?.setAttribute('aria-describedby', this._id);
    const tile = tileGeometry(readPitch(this.#host), this.#env.devicePixelRatio()).cssTile;
    this.#anchorWidth.set(Math.round(this.#host.offsetWidth / tile));
  });
  readonly #clearTimer = inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));

  protected readonly _bitmap = computed(() =>
    drawTooltip({ text: this.text(), align: this.align(), anchorWidth: this.#anchorWidth() }),
  );

  protected _show(delayMs: number): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this._open.set(true), delayMs);
  }

  protected _hide(): void {
    clearTimeout(this.#timer);
    this._open.set(false);
  }

  protected _onFocus(event: FocusEvent): void {
    if ((event.target as HTMLElement).matches(':focus-visible')) this._show(0);
  }
}
