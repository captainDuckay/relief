import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  Bitmap,
  PixelSize,
  ReliefButtonGroup,
  ReliefText,
  ReliefTextField,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { singleLayer, startsInMotion } from '../functions';
import {
  BRICK_BOX_USES,
  BRICK_COUNT,
  MORE_PICTURE_CHOICES,
  PICTURE_CHOICES,
  TOUR,
  TOUR_MS,
} from './constants';
import {
  allPlaced,
  bricksAt,
  drawBricks,
  moveBricks,
  pictureOf,
  pictureTargets,
  sendTo,
  targetsFor,
} from './functions';
import { Brick } from './models';
import { PictureName } from './types';

@Component({
  selector: 'app-brick-box',
  imports: [Exhibit, ReliefButtonGroup, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './brick-box.html',
  styleUrl: '../toy.css',
})
export class BrickBox {
  protected readonly _uses = BRICK_BOX_USES;
  protected readonly _choices = PICTURE_CHOICES;
  protected readonly _moreChoices = MORE_PICTURE_CHOICES;

  protected readonly _picture = signal<PictureName>('rocket');
  protected readonly _word = signal('Hello');
  protected readonly _playing = signal(startsInMotion());
  readonly #stage = signal<PixelSize>({ width: 0, height: 0 });
  readonly #bricks = signal<readonly Brick[]>([]);
  readonly #used = signal(0);

  protected readonly _layers = computed(() =>
    singleLayer(drawBricks(this.#bricks(), this.#stage())),
  );
  protected readonly _count = computed(
    () => `${this.#used()} in use, ${BRICK_COUNT - this.#used()} spare`,
  );

  #touring = true;
  #nextStop = performance.now() + TOUR_MS;
  #second = -1;

  protected _resize(stage: PixelSize): void {
    this.#stage.set(stage);
    this.#bricks.set(bricksAt(targetsFor(this.#draw(), BRICK_COUNT, stage)));
  }

  protected _choose(picture: string): void {
    if (!picture) return;
    this.#touring = false;
    this.#build(picture as PictureName);
  }

  protected _spell(word: string): void {
    this._word.set(word);
    this._choose('word');
  }

  protected _tick(): void {
    this.#continueTour();
    this.#keepTime();
    if (!allPlaced(this.#bricks())) this.#bricks.update(moveBricks);
  }

  #continueTour(): void {
    if (!this.#touring || performance.now() < this.#nextStop) return;
    this.#nextStop = performance.now() + TOUR_MS;
    this.#build(TOUR[(TOUR.indexOf(this._picture()) + 1) % TOUR.length]);
  }

  #keepTime(): void {
    const second = new Date().getSeconds();
    if (this._picture() !== 'clock' || second === this.#second) return;
    this.#second = second;
    this.#build('clock');
  }

  #build(picture: PictureName): void {
    this._picture.set(picture);
    const targets = targetsFor(this.#draw(), BRICK_COUNT, this.#stage());
    this.#bricks.update((bricks) =>
      this._playing() ? sendTo(bricks, targets) : bricksAt(targets),
    );
  }

  #draw(): Bitmap {
    const picture = pictureOf(
      this._picture(),
      this._word(),
      new Date(),
      this.#stage(),
      BRICK_COUNT,
    );
    this.#used.set(pictureTargets(picture, this.#stage()).length);
    return picture;
  }
}
