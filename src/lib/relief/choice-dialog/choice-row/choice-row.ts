import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { bigIcon } from '../../core/big-icons';
import { ReliefEnvironment } from '../../core/environment';
import { measureInTiles } from '../../core/measure';
import { ReliefProgramPicture } from '../../program-picture/program-picture';
import { ReliefTiles } from '../../tiles/tiles';
import { drawChoiceRow } from '../functions';
import { DialogChoice } from '../models';

const MIN_WIDTH = 80;

/** One choice of a choice dialog: a native radio inside its label, drawn as a row. */
@Component({
  selector: 'label[rl-choice-row]',
  imports: [ReliefTiles, ReliefProgramPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './choice-row.html',
  styleUrl: './choice-row.css',
})
export class ReliefChoiceRow {
  readonly choice = input.required<DialogChoice>();
  /** The name shared by every radio of the group. */
  readonly name = input.required<string>();
  readonly checked = input(false);
  readonly selected = output<void>();

  readonly #space = measureInTiles(
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
    inject(ReliefEnvironment),
  );
  protected readonly _focusVisible = signal(false);
  protected readonly _accessibleName = computed(() =>
    [this.choice().label, this.choice().supporting].filter(Boolean).join(', '),
  );
  protected readonly _fallback = computed(() => bigIcon(this.choice().icon));
  protected readonly _bitmap = computed(() =>
    drawChoiceRow({
      width: Math.max(MIN_WIDTH, this.#space()[0]),
      choice: this.choice(),
      checked: this.checked(),
      focusVisible: this._focusVisible(),
    }),
  );

  protected _onFocus(event: FocusEvent): void {
    this._focusVisible.set((event.target as HTMLElement).matches(':focus-visible'));
  }
}
