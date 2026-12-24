import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  PixelPoint,
  PixelSize,
  ReliefButton,
  ReliefButtonGroup,
  ReliefSlider,
  ReliefText,
} from '../../../lib/relief';
import { Exhibit } from '../exhibit/exhibit';
import { startsInMotion, tilesAlong } from '../functions';
import { StageStroke } from '../models';
import { ISLAND_USES, SCULPT_TOOLS } from './constants';
import { levelsAbove, newIsland, sculpt, seaGlints, sheetAt, stackSheets } from './functions';
import { Terrain } from './models';
import { SculptTool } from './types';

const FIRST_SEED = 11;
const RAISE_AMOUNT = 0.05;
const DIG_AMOUNT = -0.05;
const SEA_LEVEL_PERCENT = 100;
const SWAY_TICKS = 18;
const SHORE_MARGIN = 0.05;

@Component({
  selector: 'app-island',
  imports: [Exhibit, ReliefButton, ReliefButtonGroup, ReliefSlider, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './island.html',
  styleUrl: '../toy.css',
})
export class Island {
  protected readonly _uses = ISLAND_USES;
  protected readonly _tools = SCULPT_TOOLS;

  protected readonly _tool = signal<string>('raise' satisfies SculptTool);
  protected readonly _sea = signal(0);
  protected readonly _playing = signal(startsInMotion());

  readonly #terrain = signal<Terrain>({ width: 0, height: 0, heights: new Float32Array() });
  readonly #levels = computed(() => levelsAbove(this._sea() / SEA_LEVEL_PERCENT));
  readonly #sheets = computed(() => this.#levels().map((level) => sheetAt(this.#terrain(), level)));
  readonly #tick = signal(0);
  readonly #pointer = signal<PixelPoint | null>(null);
  readonly #lean = computed(() => this.#pointer() ?? this.#sway());
  readonly #glints = computed(() =>
    seaGlints(this.#terrain(), this.#levels()[0] - SHORE_MARGIN, this.#tick()),
  );

  protected readonly _layers = computed(() =>
    stackSheets(this.#glints(), this.#sheets(), this.#lean()),
  );

  #seed = FIRST_SEED;
  #stage: PixelSize = { width: 0, height: 0 };

  protected _resize(stage: PixelSize): void {
    this.#stage = stage;
    this.#terrain.set(newIsland(stage, this.#seed));
  }

  protected _discover(): void {
    this.#seed++;
    this.#terrain.set(newIsland(this.#stage, this.#seed));
  }

  protected _sculpt(stroke: StageStroke): void {
    const amount = this._tool() === 'dig' ? DIG_AMOUNT : RAISE_AMOUNT;
    const path = tilesAlong(stroke);
    this.#terrain.update((terrain) => sculpt(terrain, path[path.length - 1], amount));
  }

  protected _lookFrom(point: PixelPoint | null): void {
    const { width, height } = this.#stage;
    this.#pointer.set(point && { x: 1 - (point.x / width) * 2, y: 1 - (point.y / height) * 2 });
  }

  protected _tick(): void {
    this.#tick.update((tick) => tick + 1);
  }

  #sway(): PixelPoint {
    const angle = this.#tick() / SWAY_TICKS;
    return { x: Math.cos(angle) * 0.6, y: Math.sin(angle) * 0.6 };
  }
}
