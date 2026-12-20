import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  ReliefFabMenu,
  ReliefIconButton,
  ReliefLoading,
  ReliefSketch,
  ReliefSplitButton,
  ReliefText,
  ReliefToolbar,
} from '../../../lib/relief';
import { DUNES, EXPORT_DURATION_MS, EXPORT_ITEMS, PAINT_ADDS, PAINT_TOOLS } from './constants';

@Component({
  selector: 'app-paint-panel',
  imports: [
    ReliefFabMenu,
    ReliefIconButton,
    ReliefLoading,
    ReliefSketch,
    ReliefSplitButton,
    ReliefText,
    ReliefToolbar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './paint-panel.html',
  styleUrl: './paint-panel.css',
})
export class PaintPanel {
  protected readonly _tools = PAINT_TOOLS;
  protected readonly _exportItems = EXPORT_ITEMS;
  protected readonly _adds = PAINT_ADDS;
  protected readonly _dunes = DUNES;
  protected readonly _tool = signal('Pen');
  protected readonly _exporting = signal(false);
  protected readonly _status = signal('Not exported yet');

  #exportTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#exportTimer));
  }

  protected _export(as: string): void {
    this._exporting.set(true);
    clearTimeout(this.#exportTimer);
    this.#exportTimer = setTimeout(() => {
      this._status.set(`Exported ${as}`);
      this._exporting.set(false);
    }, EXPORT_DURATION_MS);
  }
}
