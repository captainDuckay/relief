import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Bitmap, PixelSize, ReliefButtonGroup, ReliefText } from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { clamp, singleLayer, startsInMotion } from '../functions';
import { StageStroke } from '../models';
import { Camera } from './camera';
import { LENS_SUBJECTS, LENS_USES } from './constants';
import { develop, planetLight, donutLight } from './functions';
import { Turn } from './models';
import { CameraState, LensSubject } from './types';

const SPIN_PER_TICK = 0.045;
const TUMBLE_PER_TICK = 0.028;
const RADIANS_PER_TILE = 0.025;
const FARTHEST_TILT = 1.3;

const CAMERA_NOTES: Readonly<Record<CameraState, string>> = {
  off: 'The camera is off',
  asking: 'Waiting for your camera',
  on: 'Only you see this. Nothing is kept or sent.',
  refused: 'No camera, or it was not allowed',
};

@Component({
  selector: 'app-lens',
  imports: [Exhibit, ReliefButtonGroup, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lens.html',
  styleUrl: '../toy.css',
})
export class Lens {
  protected readonly _uses = LENS_USES;
  protected readonly _subjects = LENS_SUBJECTS;

  protected readonly _subject = signal<LensSubject>('planet');
  protected readonly _playing = signal(startsInMotion());
  readonly #stage = signal<PixelSize>({ width: 0, height: 0 });
  readonly #turn = signal<Turn>({ around: 0.6, over: 0.42 });
  readonly #portrait = signal(new Bitmap(0, 0));

  readonly #picture = computed(() => {
    const stage = this.#stage();
    switch (this._subject()) {
      case 'planet':
        return develop(planetLight(stage, this.#turn()), stage);
      case 'donut':
        return develop(donutLight(stage, this.#turn()), stage);
      case 'camera':
        return this.#portrait();
    }
  });
  protected readonly _layers = computed(() => singleLayer(this.#picture()));
  protected readonly _note = computed(() =>
    this._subject() === 'camera'
      ? CAMERA_NOTES[this.#camera.state()]
      : 'Drag to turn it. Two shades, no grays.',
  );

  readonly #camera = new Camera();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#camera.close());
  }

  protected _resize(stage: PixelSize): void {
    this.#stage.set(stage);
    this.#portrait.set(new Bitmap(stage.width, stage.height));
  }

  protected _aim(subject: string): void {
    if (subject === this._subject()) return;
    this._subject.set(subject as LensSubject);
    if (subject === 'camera') {
      this._playing.set(true);
      void this.#camera.open();
    } else {
      this.#camera.close();
      this.#portrait.set(new Bitmap(this.#stage().width, this.#stage().height));
    }
  }

  protected _drag({ from, to }: StageStroke): void {
    this.#turn.update(({ around, over }) => ({
      around: around - (to.x - from.x) * RADIANS_PER_TILE,
      over: this.#tilted(over + (to.y - from.y) * RADIANS_PER_TILE),
    }));
  }

  protected _tick(): void {
    if (this._subject() === 'camera') {
      const light = this.#camera.look(this.#stage());
      if (light) this.#portrait.set(develop(light, this.#stage()));
      return;
    }
    const tumble = this._subject() === 'donut' ? TUMBLE_PER_TICK : 0;
    this.#turn.update(({ around, over }) => ({
      around: around + SPIN_PER_TICK,
      over: over + tumble,
    }));
  }

  /** A planet stays upright: its ring would vanish past its poles. */
  #tilted(over: number): number {
    return this._subject() === 'planet' ? clamp(over, -FARTHEST_TILT, FARTHEST_TILT) : over;
  }
}
