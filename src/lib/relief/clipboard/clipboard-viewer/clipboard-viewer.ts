import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ReliefText } from '../../text/text';
import { ReliefClipboard } from '../clipboard';
import { ReliefClipboardEntry } from '../clipboard-entry/clipboard-entry';

/**
 * Shows what is on the clipboard: a sentence about it, then each item.
 * Put it in a window for a "Show Clipboard" command. The sentence is a
 * polite live region, so a cut or copy is heard as it happens.
 */
@Component({
  selector: 'rl-clipboard-viewer',
  imports: [ReliefText, ReliefClipboardEntry],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clipboard-viewer.html',
  styleUrl: './clipboard-viewer.css',
})
export class ReliefClipboardViewer {
  readonly label = input('Clipboard');

  readonly #clipboard = inject(ReliefClipboard);
  protected readonly _items = this.#clipboard.items;
  protected readonly _cut = this.#clipboard.isCut;
  protected readonly _description = this.#clipboard.description;
}
