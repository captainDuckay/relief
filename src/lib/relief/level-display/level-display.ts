import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { paperClip } from '../core/paper';
import { ReliefTiles } from '../tiles/tiles';
import { drawLevel } from './functions';
import { LevelReading } from './models';

const ELEVATION = 2.2;

/**
 * Shows a level for a moment when a key on the keyboard changes it: the
 * volume, the brightness. Give it a new `reading` each time; it goes away by
 * itself. The owner positions it.
 */
@Component({
  selector: 'rl-level-display',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status' },
  templateUrl: './level-display.html',
  styleUrl: './level-display.css',
})
export class ReliefLevelDisplay {
  readonly reading = input<LevelReading | null>(null);
  /** Milliseconds it stays after the last change; 0 keeps it. */
  readonly duration = input(1600, { transform: numberAttribute });

  protected readonly _elevation = ELEVATION;
  protected readonly _shown = signal<LevelReading | null>(null);
  protected readonly _label = computed(() => {
    const shown = this._shown();
    return shown ? `${shown.label} ${Math.round(shown.value)}%` : '';
  });
  protected readonly _bitmap = computed(() => {
    const shown = this._shown();
    return shown && drawLevel(shown);
  });
  protected readonly _paperClip = computed(() => paperClip(this._bitmap()));

  readonly #showing = effect((onCleanup) => {
    this._shown.set(this.reading());
    const duration = this.duration();
    if (!duration) return;
    const timer = setTimeout(() => this._shown.set(null), duration);
    onCleanup(() => clearTimeout(timer));
  });
}
