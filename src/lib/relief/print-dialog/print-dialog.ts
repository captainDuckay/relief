import {
  ChangeDetectionStrategy,
  Component,
  WritableSignal,
  computed,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefMenu } from '../menu/menu';
import { MenuItem } from '../menu/models';
import { ReliefRadioGroup } from '../radio/radio-group';
import { ReliefSegmented } from '../segmented/segmented';
import { SegmentOption } from '../segmented/models';
import { ReliefSwitch } from '../switch/switch';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefTiles } from '../tiles/tiles';
import { MAX_COPIES, ORIENTATION_OPTIONS, PAGES_OPTIONS, PAPER_OPTIONS } from './constants';
import { changedCopies, drawPrintPreview, parsePages, sheetCount, sheetLabel } from './functions';
import { PrintJob, PrintTarget } from './models';
import { PrintOrientation, PrintedPages } from './types';

let nextFormId = 0;

/**
 * How something is printed: on which printer, how many copies, which pages,
 * and how they lie on the paper. A small picture shows the pile that comes
 * out, and how many sheets it takes. Every time it opens it starts over.
 */
@Component({
  selector: 'rl-print-dialog',
  imports: [
    ReliefDialog,
    ReliefTiles,
    ReliefText,
    ReliefMenu,
    ReliefIconButton,
    ReliefRadioGroup,
    ReliefTextField,
    ReliefSegmented,
    ReliefSwitch,
    ReliefButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './print-dialog.html',
  styleUrl: './print-dialog.css',
})
export class ReliefPrintDialog {
  readonly open = model(false);
  readonly title = input('Print');
  readonly printers = input.required<readonly PrintTarget[]>();
  /** The id of the printer chosen to begin with; the first one when it is not there. */
  readonly preferred = input('');
  /** How many pages there are. */
  readonly pages = input(1, { transform: numberAttribute });
  readonly papers = input<readonly SegmentOption[]>(PAPER_OPTIONS);
  readonly width = input(340, { transform: numberAttribute });
  readonly printed = output<PrintJob>();
  /** The dialog was left without printing. */
  readonly cancelled = output<void>();

  protected readonly _formId = `rl-print-dialog-${nextFormId++}`;
  protected readonly _pagesOptions = PAGES_OPTIONS;
  protected readonly _orientationOptions = ORIENTATION_OPTIONS;
  protected readonly _mostCopies = MAX_COPIES;

  protected readonly _printerId = this.#startingAt(() => this.preferred());
  protected readonly _copies = this.#startingAt(() => 1);
  protected readonly _which = this.#startingAt<string>(() => 'all' satisfies PrintedPages);
  protected readonly _range = this.#startingAt(() => '');
  protected readonly _twoSided = this.#startingAt(() => false);
  protected readonly _colour = this.#startingAt(() => true);
  protected readonly _paper = this.#startingAt(() => this.papers()[0]?.value ?? '');
  protected readonly _orientation = this.#startingAt<string>(
    () => 'portrait' satisfies PrintOrientation,
  );

  protected readonly _printer = computed(
    () => this.printers().find(({ id }) => id === this._printerId()) ?? this.printers()[0],
  );
  protected readonly _printerItems = computed(() =>
    this.printers().map(({ id, name }): MenuItem => ({
      value: id,
      label: name,
      checked: id === this._printer()?.id,
    })),
  );
  protected readonly _chosenPages = computed(() =>
    this._which() === 'all'
      ? Array.from({ length: this.pages() }, (_, page) => page + 1)
      : parsePages(this._range(), this.pages()),
  );
  protected readonly _rangeError = computed(() =>
    this._range() && !this._chosenPages() ? `Like 1-3, 5, up to ${this.pages()}.` : '',
  );
  readonly #sheets = computed(() =>
    sheetCount(this._chosenPages()?.length ?? 0, this._copies(), this._twoSided()),
  );
  protected readonly _sheetLabel = computed(() => sheetLabel(this.#sheets()));
  protected readonly _preview = computed(() =>
    drawPrintPreview({
      landscape: this._orientation() === 'landscape',
      sheets: this.#sheets(),
      twoSided: this._twoSided(),
    }),
  );
  protected readonly _canPrint = computed(() => !!this._printer() && !!this._chosenPages());

  protected _changeCopies(by: number): void {
    this._copies.update((copies) => changedCopies(copies, by));
  }

  protected _print(event: Event): void {
    event.preventDefault();
    const printer = this._printer();
    const pages = this._chosenPages();
    if (!printer || !pages) return;
    const job: PrintJob = {
      printer: printer.id,
      copies: this._copies(),
      pages,
      twoSided: this._twoSided(),
      colour: this._colour(),
      landscape: this._orientation() === 'landscape',
      paper: this._paper(),
    };
    this.open.set(false);
    this.printed.emit(job);
  }

  protected _onOpenChange(open: boolean): void {
    if (!open) this._cancel();
  }

  protected _cancel(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.cancelled.emit();
  }

  /** A setting that is itself again every time the dialog opens. */
  #startingAt<T>(value: () => T): WritableSignal<T> {
    return linkedSignal(() => {
      this.open();
      return value();
    });
  }
}
