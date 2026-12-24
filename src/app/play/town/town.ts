import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  Bitmap,
  PixelPoint,
  PixelSize,
  ReliefButton,
  ReliefSwitch,
  ReliefText,
  ReliefTextField,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { seededRandom, singleLayer, startsInMotion } from '../functions';
import { StageStroke } from '../models';
import { FIRST_RESIDENTS, MOST_RESIDENTS, TOWN_USES } from './constants';
import { arrival, drawTown, live, settled, townGround } from './functions';
import { Resident } from './models';

@Component({
  selector: 'app-town',
  imports: [Exhibit, ReliefButton, ReliefSwitch, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './town.html',
  styleUrl: '../toy.css',
})
export class Town {
  protected readonly _uses = TOWN_USES;

  protected readonly _word = signal('Relief');
  protected readonly _night = signal(false);
  protected readonly _playing = signal(startsInMotion());
  readonly #stage = signal<PixelSize>({ width: 0, height: 0 });
  readonly #ground = computed<Bitmap>(() => townGround(this._word(), this.#stage()));
  readonly #residents = signal<readonly Resident[]>([]);
  readonly #tick = signal(0);

  protected readonly _layers = computed(() =>
    singleLayer(drawTown(this.#ground(), this.#residents(), this._night(), this.#tick())),
  );
  protected readonly _full = computed(() => this.#residents().length >= MOST_RESIDENTS);
  protected readonly _count = computed(() => `${this.#residents().length} live here`);

  readonly #random = seededRandom(7);
  #visitor: PixelPoint | null = null;

  protected _resize(stage: PixelSize): void {
    this.#stage.set(stage);
    const people = Array.from({ length: FIRST_RESIDENTS }, (_, id) => {
      const x = ((id + 0.5) / FIRST_RESIDENTS) * stage.width;
      return settled(arrival(id, x, 0, this.#random), this.#ground());
    });
    this.#residents.set(people);
  }

  protected _invite(): void {
    this.#welcome(this.#random() * this.#stage().width * 0.9 + this.#stage().width * 0.05, 0);
    this._playing.set(true);
  }

  protected _drop({ first, to }: StageStroke): void {
    if (first) this.#welcome(to.x, to.y);
  }

  protected _look(visitor: PixelPoint | null): void {
    this.#visitor = visitor;
  }

  protected _tick(): void {
    const surroundings = {
      ground: this.#ground(),
      night: this._night(),
      visitor: this.#visitor,
    };
    this.#residents.update((residents) =>
      residents.map((resident) => live(resident, surroundings, this.#random)),
    );
    this.#tick.update((tick) => tick + 1);
  }

  #welcome(x: number, y: number): void {
    if (this._full()) return;
    this.#residents.update((residents) => [
      ...residents,
      arrival(residents.length, x, y, this.#random),
    ]);
  }
}
