import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { ReliefTiles } from '../../tiles/tiles';
import { optionPlacement, suggestionPanelBitmap } from '../functions';
import { SearchSuggestion } from '../models';

/** The listbox of a search bar: its suggestions drawn in tiles, each with a real option over it. */
@Component({
  selector: 'rl-search-panel',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'listbox',
    '[id]': 'listId()',
    '[attr.aria-label]': 'label()',
  },
  templateUrl: './search-panel.html',
  styleUrl: './search-panel.css',
})
export class ReliefSearchPanel {
  readonly listId = input.required<string>();
  readonly label = input('');
  readonly suggestions = input.required<readonly SearchSuggestion[]>();
  /** The normalized text being searched for, underlined where it matches. */
  readonly query = input('');
  readonly width = input.required<number>();
  /** Whether the panel is showing; its tiles reveal downwards each time it opens. */
  readonly open = input(false);
  /** The index of the option the arrow keys or pointer are on, or -1. */
  readonly active = model(-1);
  readonly picked = output<SearchSuggestion>();

  protected readonly _placements = computed(() => {
    const rows = this.suggestions().length;
    return this.suggestions().map((_, i) => optionPlacement(i, rows));
  });

  protected readonly _bitmap = computed(() =>
    suggestionPanelBitmap(this.width(), this.suggestions(), this.query(), this.active()),
  );
}
