import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import {
  ReliefIconButton,
  ReliefSearch,
  ReliefSegmented,
  ReliefTooltip,
  SearchSuggestion,
  SegmentOption,
} from '../../../../lib/relief';

@Component({
  selector: 'app-mail-head',
  imports: [ReliefIconButton, ReliefSearch, ReliefSegmented, ReliefTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mail-head.html',
  styleUrl: './mail-head.css',
})
export class MailHead {
  readonly filters = input.required<readonly SegmentOption[]>();
  readonly suggestions = input.required<readonly SearchSuggestion[]>();
  readonly filter = model.required<string>();
  readonly query = model.required<string>();
  readonly searching = model.required<boolean>();
  readonly picked = output<SearchSuggestion>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);

  protected readonly _searchLabel = computed(() =>
    this.searching() ? 'Close search' : 'Search mail',
  );

  protected _toggleSearch(): void {
    this.searching.update((searching) => !searching);
    this.query.set('');
    if (!this.searching()) return;
    afterNextRender(
      () => this.#host.nativeElement.querySelector<HTMLInputElement>('rl-search input')?.focus(),
      { injector: this.#injector },
    );
  }
}
