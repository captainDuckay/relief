import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { tileGeometry } from '../core/functions';
import { ClientBox } from '../core/models';
import { readPitch } from '../core/painter';
import { paperClip } from '../core/paper';
import { ReliefTiles } from '../tiles/tiles';
import { CANDIDATES_PER_PAGE } from './constants';
import {
  candidateBox,
  candidateMove,
  candidatesLayout,
  drawCandidates,
  pageArrowBox,
  placeCandidates,
} from './functions';
import { CandidatePage } from './models';
import { PageStep } from './types';

/**
 * The choices an input method has for what is being typed, such as Japanese
 * typed with Latin letters. It stays under the text and never takes the focus
 * from it: while it is shown, the keys 1 to 9 pick a choice, the up and down
 * arrows move between them, the others turn the page, Enter picks the chosen
 * one and Escape leaves the text as it is.
 */
@Component({
  selector: 'rl-candidates',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.placed]': '!!_place()',
    '[style.left.px]': '_place()?.left',
    '[style.top.px]': '_place()?.top',
    '(pointerdown)': '$event.preventDefault()',
  },
  templateUrl: './candidates.html',
  styleUrl: './candidates.css',
})
export class ReliefCandidates {
  /** The choices on this page, nine at most. */
  readonly candidates = input.required<readonly string[]>();
  readonly chosen = model(0);
  readonly hasPrevious = input(false, { transform: booleanAttribute });
  readonly hasNext = input(false, { transform: booleanAttribute });
  readonly label = input('Suggestions');
  /** The box of the text being typed, in the window. Without one the list stands where it is put. */
  readonly at = input<ClientBox | null>(null);
  /** Emits the number of the choice taken, from 0. */
  readonly picked = output<number>();
  readonly turned = output<PageStep>();
  readonly dismissed = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #environment = inject(ReliefEnvironment);

  protected readonly _page = computed<CandidatePage>(() => ({
    candidates: this.candidates().slice(0, CANDIDATES_PER_PAGE),
    chosen: this.chosen(),
    hasPrevious: this.hasPrevious(),
    hasNext: this.hasNext(),
  }));
  readonly #layout = computed(() => candidatesLayout(this._page()));
  protected readonly _bitmap = computed(() => drawCandidates(this._page(), this.#layout()));
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));
  protected readonly _boxes = computed(() =>
    this._page().candidates.map((_, i) => candidateBox(this.#layout(), i)),
  );
  protected readonly _arrows = computed(() =>
    [
      { step: -1 as const, label: 'Previous page', shown: this.hasPrevious() },
      { step: 1 as const, label: 'Next page', shown: this.hasNext() },
    ]
      .filter(({ shown }) => shown)
      .map((arrow) => ({ ...arrow, box: pageArrowBox(this.#layout(), arrow.step) })),
  );
  protected readonly _place = computed(() => {
    const at = this.at();
    if (!at) return null;
    const { cssTile } = tileGeometry(
      readPitch(this.#host.parentElement ?? this.#host),
      this.#environment.devicePixelRatio(),
    );
    return placeCandidates(at, this.#layout(), cssTile, { width: innerWidth, height: innerHeight });
  });

  constructor() {
    // The text field has the focus, so its keys are caught on their way down to it.
    const listener = (event: KeyboardEvent) => this.#onKey(event);
    document.addEventListener('keydown', listener, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      document.removeEventListener('keydown', listener, { capture: true }),
    );
  }

  #onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const move = candidateMove(event.key, this._page());
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    switch (move.do) {
      case 'pick':
        return this.picked.emit(move.index);
      case 'choose':
        return this.chosen.set(move.index);
      case 'turn':
        return this._turn(move.step);
      case 'leave':
        return this.dismissed.emit();
    }
  }

  protected _turn(step: PageStep): void {
    if (step === 1 ? this.hasNext() : this.hasPrevious()) this.turned.emit(step);
  }
}
