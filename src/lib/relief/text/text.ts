import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { RevealDirection } from '../core/types';
import { DEFAULT_REVEAL_DURATION_MS } from '../tiles/constants';
import { ReliefTiles } from '../tiles/tiles';
import { drawTextBlock, wrapWidth } from './functions';
import { TextAlign } from './types';

/**
 * Text set in Relief Sans and painted as tiles.
 *
 * The words are also in the DOM, hidden from sight, so they can be read
 * aloud, found and copied. Wrap it in a heading or paragraph for semantics.
 */
@Component({
  selector: 'rl-text',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './text.html',
  styleUrl: './text.css',
  host: { '[class.fill]': 'fill()' },
})
export class ReliefText {
  readonly text = input('');
  /** Wrap at this many tiles. 0 keeps everything on one line. */
  readonly maxWidth = input(0, { transform: numberAttribute });
  /** Wrap to the width the text is given, never past `maxWidth` if that is set. */
  readonly fill = input(false, { transform: booleanAttribute });
  readonly align = input<TextAlign>('start');
  /** Knock the text out of a solid block. */
  readonly inverse = input(false, { transform: booleanAttribute });
  readonly underline = input(false, { transform: booleanAttribute });
  /** Secondary text: the same letters in quiet ink, a smaller step darker than the plane. */
  readonly secondary = input(false, { transform: booleanAttribute });
  /** Integer magnification of the glyphs ("fat bits"). Prefer a larger pitch instead. */
  readonly magnify = input(1, { transform: numberAttribute });
  /** Characters shown so far, for typing animations. -1 shows everything. */
  readonly visibleChars = input(-1, { transform: numberAttribute });
  readonly caret = input(false, { transform: booleanAttribute });
  readonly padding = input(0, { transform: numberAttribute });
  readonly elevation = input(1, { transform: numberAttribute });
  readonly reveal = input<RevealDirection>('none');
  /** How long the arrival waits before it starts, in milliseconds. */
  readonly revealDelay = input(0, { transform: numberAttribute });
  /** How long the arrival takes, in milliseconds. */
  readonly revealDuration = input(DEFAULT_REVEAL_DURATION_MS, { transform: numberAttribute });

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _bitmap = computed(() =>
    drawTextBlock({
      text: this.text(),
      wrapWidth: wrapWidth(
        this.maxWidth(),
        this.fill(),
        this.fill() ? this.#space()[0] : 0,
        this.magnify(),
      ),
      align: this.align(),
      inverse: this.inverse(),
      underline: this.underline(),
      secondary: this.secondary(),
      magnify: this.magnify(),
      visibleChars: this.visibleChars(),
      caret: this.caret(),
      padding: this.padding(),
    }),
  );
}
