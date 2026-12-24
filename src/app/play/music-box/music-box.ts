import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Bitmap, PixelSize, ReliefButton, ReliefSwitch, ReliefText } from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { copyBitmap, seededRandom, singleLayer, startsInMotion, tilesAlong } from '../functions';
import { StageStroke } from '../models';
import { Chimes } from './chimes';
import { FIRST_TUNE, MUSIC_USES, NOTES, STEPS } from './constants';
import { drawTune, nextBar, noteFrequency, noteUnder, notesAt, withNewNotes } from './functions';

const TICKS_PER_STEP = 5;
const SURPRISE_NOTES = 24;

@Component({
  selector: 'app-music-box',
  imports: [Exhibit, ReliefButton, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './music-box.html',
  styleUrl: '../toy.css',
})
export class MusicBox {
  protected readonly _uses = MUSIC_USES;

  protected readonly _sound = signal(false);
  protected readonly _alive = signal(false);
  protected readonly _playing = signal(startsInMotion());
  readonly #tune = signal(Bitmap.fromRows(FIRST_TUNE));
  readonly #stage = signal<PixelSize>({ width: 0, height: 0 });
  readonly #tick = signal(0);
  readonly #step = computed(() => Math.floor(this.#tick() / TICKS_PER_STEP) % STEPS);

  protected readonly _layers = computed(() =>
    singleLayer(drawTune(this.#tune(), this.#step(), this.#tick() % TICKS_PER_STEP, this.#stage())),
  );
  protected readonly _count = computed(() => `${this.#tune().litCount()} notes`);

  readonly #random = seededRandom(5);
  readonly #chimes = new Chimes();
  #writing: 0 | 1 = 1;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#chimes.close());
  }

  protected _resize(stage: PixelSize): void {
    this.#stage.set(stage);
  }

  protected _hear(sound: boolean): void {
    this._sound.set(sound);
    if (!sound) return this.#chimes.close();
    this.#chimes.open();
    this._playing.set(true);
  }

  protected _surprise(): void {
    this.#tune.set(withNewNotes(new Bitmap(STEPS, NOTES), SURPRISE_NOTES, this.#random));
  }

  protected _clear(): void {
    this.#tune.set(new Bitmap(STEPS, NOTES));
  }

  protected _write(stroke: StageStroke): void {
    const notes = tilesAlong(stroke).flatMap((point) => noteUnder(point, this.#stage()) ?? []);
    if (!notes.length) return;
    if (stroke.first) this.#writing = this.#tune().get(notes[0].x, notes[0].y) ? 0 : 1;
    const tune = copyBitmap(this.#tune());
    for (const { x, y } of notes) tune.set(x, y, this.#writing);
    this.#tune.set(tune);
  }

  protected _tick(): void {
    this.#tick.update((tick) => tick + 1);
    if (this.#tick() % TICKS_PER_STEP) return;
    if (this._alive() && this.#step() === 0) {
      this.#tune.update((tune) => nextBar(tune, this.#random));
    }
    for (const row of notesAt(this.#tune(), this.#step())) {
      this.#chimes.strike(noteFrequency(row));
    }
  }
}
