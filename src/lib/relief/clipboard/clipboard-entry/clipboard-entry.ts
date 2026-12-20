import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { ReliefEnvironment } from '../../core/environment';
import { measureInTiles } from '../../core/measure';
import { ReliefTiles } from '../../tiles/tiles';
import { entryBitmap } from '../functions';
import { ClipboardItem } from '../models';

const MIN_ENTRY_W = 80;

/** One thing on the clipboard; dimmed when it was cut and waits to be moved. */
@Component({
  selector: 'li[rl-clipboard-entry]',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clipboard-entry.html',
  styleUrl: './clipboard-entry.css',
})
export class ReliefClipboardEntry {
  readonly item = input.required<ClipboardItem>();
  readonly cut = input(false, { transform: booleanAttribute });

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );

  protected readonly _bitmap = computed(() =>
    entryBitmap(Math.max(MIN_ENTRY_W, this.#space()[0]), this.item(), this.cut()),
  );
}
