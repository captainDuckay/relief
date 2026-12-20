import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { ReliefEnvironment } from '../../core/environment';
import { measureInTiles } from '../../core/measure';
import { ShortcutEntry } from '../../shortcuts/models';
import { ReliefTiles } from '../../tiles/tiles';
import { shortcutRowBitmap } from '../functions';

const MIN_ROW_W = 60;

/** One shortcut in the help: a term and its keys, drawn as a label and keycaps. */
@Component({
  selector: 'div[rl-shortcut-row]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shortcut-row.html',
  styleUrl: './shortcut-row.css',
})
export class ReliefShortcutRow {
  readonly entry = input.required<ShortcutEntry>();

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _bitmap = computed(() => {
    const entry = this.entry();
    return shortcutRowBitmap(Math.max(MIN_ROW_W, this.#space()[0]), entry.label, entry.keycaps);
  });
}
