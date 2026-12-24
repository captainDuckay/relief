import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  Bitmap,
  PixelSize,
  ReliefButton,
  ReliefButtonGroup,
  ReliefText,
  ReliefTextField,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { seededRandom, singleLayer, startsInMotion, tilesAlong } from '../functions';
import { StageStroke } from '../models';
import { SAND_SCENES, SAND_USES } from './constants';
import { crumble, fall, grainCount, hasStone, pour, runTap, sceneOf } from './functions';
import { Gravity, SandScene } from './types';

const FALLS_PER_TICK = 3;
/** Crumbling speeds up: every tick this much more of what still stands turns to sand. */
const CRUMBLE_GAIN = 0.02;
/** The tap stops when this share of the stage is sand. */
const FULL_SHARE = 0.16;

@Component({
  selector: 'app-sand-box',
  imports: [Exhibit, ReliefButton, ReliefButtonGroup, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sand-box.html',
  styleUrl: '../toy.css',
})
export class SandBox {
  protected readonly _uses = SAND_USES;
  protected readonly _scenes = SAND_SCENES;

  protected readonly _scene = signal<SandScene>('word');
  protected readonly _word = signal('Later');
  protected readonly _playing = signal(startsInMotion());
  readonly #world = signal(new Bitmap(0, 0));

  protected readonly _layers = computed(() => singleLayer(this.#world()));
  readonly #grains = computed(() => grainCount(this.#world()));
  protected readonly _count = computed(() => `${this.#grains()} grains`);
  protected readonly _standing = computed(() => hasStone(this.#world()));

  readonly #random = seededRandom(1);
  #stage: PixelSize = { width: 0, height: 0 };
  #gravity: Gravity = 1;
  #crumblingTicks = 0;
  #tick = 0;

  protected _resize(stage: PixelSize): void {
    const crumblingTicks = this.#crumblingTicks;
    this.#stage = stage;
    this._reset();
    this.#crumblingTicks = crumblingTicks;
  }

  protected _reset(): void {
    this.#gravity = 1;
    this.#crumblingTicks = 0;
    this.#tick = 0;
    this.#world.set(sceneOf(this._scene(), this._word(), this.#stage));
  }

  protected _show(scene: string): void {
    this._scene.set(scene as SandScene);
    this._reset();
  }

  protected _spell(word: string): void {
    this._word.set(word);
    this._reset();
  }

  protected _letGo(): void {
    this.#crumblingTicks ||= 1;
    this._playing.set(true);
  }

  protected _tip(): void {
    this.#gravity = this.#gravity === 1 ? -1 : 1;
    this._playing.set(true);
  }

  protected _pour(stroke: StageStroke): void {
    this.#world.update((world) => pour(world, tilesAlong(stroke), this.#random));
  }

  protected _tick(): void {
    let world = this.#world();
    if (this.#crumblingTicks) {
      world = crumble(world, this.#crumblingTicks * CRUMBLE_GAIN, this.#random);
      this.#crumblingTicks++;
    }
    const tapRuns =
      this._scene() === 'word' &&
      this.#grains() < world.data.length * FULL_SHARE &&
      !this.#crumblingTicks;
    for (let i = 0; i < FALLS_PER_TICK; i++) {
      if (tapRuns) world = runTap(world, this.#tick, this.#gravity);
      world = fall(world, this.#gravity, this.#random);
    }
    this.#tick++;
    this.#world.set(world);
  }
}
