import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  PixelSize,
  ReliefButton,
  ReliefButtonGroup,
  ReliefText,
  ReliefTextField,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { singleLayer, startsInMotion, tilesAlong } from '../functions';
import { StageStroke } from '../models';
import { MOSS_KINDS, MOSS_USES, RECIPES } from './constants';
import { drawMoss, grow, plant, sowWord } from './functions';
import { MossKind } from './types';

const STEPS_PER_TICK = 12;

@Component({
  selector: 'app-moss',
  imports: [Exhibit, ReliefButton, ReliefButtonGroup, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './moss.html',
  styleUrl: '../toy.css',
})
export class Moss {
  protected readonly _uses = MOSS_USES;
  protected readonly _kinds = MOSS_KINDS;

  protected readonly _kind = signal<MossKind>('coral');
  protected readonly _word = signal('Ada');
  protected readonly _playing = signal(startsInMotion());
  readonly #culture = signal(sowWord('', { width: 0, height: 0 }));

  protected readonly _layers = computed(() => singleLayer(drawMoss(this.#culture())));

  #stage: PixelSize = { width: 0, height: 0 };

  protected _resize(stage: PixelSize): void {
    this.#stage = stage;
    this._sow();
  }

  protected _sow(): void {
    this.#culture.set(sowWord(this._word(), this.#stage));
  }

  protected _name(word: string): void {
    this._word.set(word);
    this._sow();
  }

  protected _become(kind: string): void {
    this._kind.set(kind as MossKind);
  }

  protected _plant(stroke: StageStroke): void {
    this.#culture.update((culture) => plant(culture, tilesAlong(stroke)));
  }

  protected _tick(): void {
    this.#culture.update((culture) => grow(culture, RECIPES[this._kind()], STEPS_PER_TICK));
  }
}
