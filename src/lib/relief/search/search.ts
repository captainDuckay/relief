import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { measureInTiles } from '../core/measure';
import { ReliefTextField } from '../text-field/text-field';
import { cycleIndex, matchSuggestions, normalizedQuery } from './functions';
import { SearchSuggestion } from './models';
import { ReliefSearchPanel } from './search-panel/search-panel';
import { SearchListMode } from './types';

const MIN_FILL_WIDTH = 80;
const ARROW_STEPS: Record<string, -1 | 1> = { ArrowDown: 1, ArrowUp: -1 };

let nextListId = 0;

/**
 * A search bar: a raised pill that offers suggestions as you type. The part
 * of each suggestion that matches is underlined, the one the arrow keys are
 * on is inverted, and Enter takes it. It follows the ARIA combobox pattern,
 * with the real input driving a listbox.
 */
@Component({
  selector: 'rl-search',
  imports: [ReliefTextField, ReliefSearchPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.fill]': 'width() === 0', '[class.inline]': "list() === 'inline'" },
  templateUrl: './search.html',
  styleUrl: './search.css',
})
export class ReliefSearch {
  readonly value = model('');
  readonly label = input('Search');
  readonly placeholder = input('Search');
  readonly suggestions = input<readonly SearchSuggestion[]>([]);
  /** Width in tiles, or 0 to fill the space it is given. */
  readonly width = input(180, { transform: numberAttribute });
  /**
   * `popup` floats the suggestions over what is below while the field has
   * focus; `inline` keeps them in the flow under it, for a search view.
   */
  readonly list = input<SearchListMode>('popup');
  /** Fires with the text when Enter is pressed without a suggestion chosen. */
  readonly submitted = output<string>();
  /** Fires when a suggestion is taken. */
  readonly picked = output<SearchSuggestion>();

  private readonly field = viewChild.required(ReliefTextField);

  protected readonly _listId = `rl-search-${nextListId++}`;
  protected readonly _focused = signal(false);
  protected readonly _active = signal(-1);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #space = measureInTiles(this.#host, inject(ReliefEnvironment));
  /** Hidden by Escape or a pick until the text changes again. */
  readonly #dismissedAt = signal<string | null>(null);

  protected readonly _width = computed(() =>
    this.width() > 0 ? this.width() : Math.max(MIN_FILL_WIDTH, this.#space()[0]),
  );
  protected readonly _query = computed(() => normalizedQuery(this.value()));
  protected readonly _matches = computed(() => matchSuggestions(this.suggestions(), this._query()));
  protected readonly _showList = computed(
    () =>
      this._matches().length > 0 &&
      (this.list() === 'inline' || (this._focused() && this.#dismissedAt() !== this.value())),
  );
  protected readonly _activeId = computed(() =>
    this._active() >= 0 ? `${this._listId}-${this._active()}` : '',
  );

  readonly #keyActions: Record<string, (event: KeyboardEvent) => void> = {
    ArrowDown: (event) => this.#moveActive(event),
    ArrowUp: (event) => this.#moveActive(event),
    Enter: (event) => this.#takeActive(event),
    Escape: (event) => this.#dismiss(event),
  };

  protected _onFocusOut(event: FocusEvent): void {
    if (!this.#host.contains(event.relatedTarget as Node)) {
      this._focused.set(false);
      this._active.set(-1);
    }
  }

  protected _onKey(event: KeyboardEvent): void {
    const action = this.#keyActions[event.key];
    if (action) action(event);
    else this._active.set(-1);
  }

  protected _pick(item: SearchSuggestion): void {
    this.value.set(item.label);
    this.#dismissedAt.set(item.label);
    this._active.set(-1);
    this.picked.emit(item);
    this.field().focus();
  }

  #moveActive(event: KeyboardEvent): void {
    event.preventDefault();
    if (this.#dismissedAt() === this.value()) this.#dismissedAt.set(null);
    const count = this._matches().length;
    if (!count) return;
    this._active.update((i) => cycleIndex(i, count, ARROW_STEPS[event.key]));
  }

  #takeActive(event: KeyboardEvent): void {
    event.preventDefault();
    const item = this._showList() ? this._matches()[this._active()] : undefined;
    if (item) {
      this._pick(item);
      return;
    }
    this.submitted.emit(this.value());
    this.#dismissedAt.set(this.value());
  }

  #dismiss(event: KeyboardEvent): void {
    if (this._showList()) {
      event.preventDefault();
      this.#dismissedAt.set(this.value());
      this._active.set(-1);
    } else if (this.value()) {
      event.preventDefault();
      this.field().clear();
    }
  }
}
