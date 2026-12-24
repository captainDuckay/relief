import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  Bitmap,
  PixelSize,
  ReliefButton,
  ReliefSwitch,
  ReliefText,
  ReliefTextField,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { singleLayer, tilesAlong } from '../functions';
import { StageStroke } from '../models';
import { WORKSHOP_USES } from './constants';
import {
  centred,
  drawOver,
  drawPlan,
  firstDrawing,
  knittingPattern,
  layBricks,
  orderList,
  printableModel,
  wordDrawing,
} from './functions';

@Component({
  selector: 'app-workshop',
  imports: [Exhibit, ReliefButton, ReliefSwitch, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workshop.html',
  styleUrl: '../toy.css',
})
export class Workshop {
  protected readonly _uses = WORKSHOP_USES;

  protected readonly _word = signal('');
  protected readonly _showsBricks = signal(false);
  readonly #drawing = signal(new Bitmap(0, 0));
  readonly #bricks = computed(() => layBricks(this.#drawing()));

  protected readonly _layers = computed(() =>
    singleLayer(this._showsBricks() ? drawPlan(this.#bricks(), this.#drawing()) : this.#drawing()),
  );
  protected readonly _empty = computed(() => !this.#bricks().length);
  protected readonly _order = computed(() => {
    const list = orderList(this.#bricks()).map(({ size, count }) => `${count} of ${size}`);
    return `${this.#drawing().litCount()} tiles, ${this.#bricks().length} bricks. ${list.join(', ')}`;
  });

  #stage: PixelSize = { width: 0, height: 0 };
  #ink: 0 | 1 = 1;
  #drawnByHand = false;

  protected _resize(stage: PixelSize): void {
    this.#stage = stage;
    if (this.#drawnByHand) this.#drawing.update((drawing) => centred(drawing, stage));
    else this._spell(this._word());
  }

  protected _spell(word: string): void {
    this.#drawnByHand = false;
    this._word.set(word);
    this.#drawing.set(word.trim() ? wordDrawing(word, this.#stage) : firstDrawing(this.#stage));
  }

  protected _clear(): void {
    this.#drawnByHand = true;
    this.#drawing.set(new Bitmap(this.#stage.width, this.#stage.height));
  }

  protected _draw(stroke: StageStroke): void {
    const path = tilesAlong(stroke);
    this.#drawnByHand = true;
    if (stroke.first) this.#ink = this.#drawing().get(path[0].x, path[0].y) ? 0 : 1;
    this.#drawing.update((drawing) => drawOver(drawing, path, this.#ink));
  }

  protected _saveModel(): void {
    this.#save('relief.stl', new Blob([printableModel(this.#drawing())], { type: 'model/stl' }));
  }

  protected _savePattern(): void {
    this.#save(
      'relief-knitting.txt',
      new Blob([knittingPattern(this.#drawing())], { type: 'text/plain' }),
    );
  }

  #save(name: string, file: Blob): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }
}
