import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ReliefCard, ReliefSketch, ReliefTiles, penAt, strokeLength } from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { HELLO, PEN_TOOL, PICKED_SWATCH, START_SWATCH } from './constants';
import { paletteBitmap, swatchesBitmap } from './functions';

@Component({
  selector: 'app-paint-scene',
  imports: [ReliefCard, ReliefSketch, ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: PaintScene }],
  templateUrl: './paint-scene.html',
  styleUrl: './paint-scene.css',
})
export class PaintScene implements HeroScene {
  readonly id = 'paint';

  protected readonly _hello = HELLO;
  protected readonly _drawn = signal(0);
  protected readonly _tool = signal(0);
  protected readonly _swatch = signal(START_SWATCH);
  protected readonly _palette = computed(() => paletteBitmap(this._tool()));
  protected readonly _swatches = computed(() => swatchesBitmap(this._swatch()));

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('.canvas'), 0.4, 0.4);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    pointer.setShape('arrow');
    this._drawn.set(0);
    this._tool.set(0);
    this._swatch.set(START_SWATCH);
    const palette = pointer.find('.palette');
    await pointer.moveTo(palette, 0.27, 0.36, 1200);
    await pointer.click(palette);
    this._tool.set(PEN_TOOL);
    pointer.setShape('pen');
    await wait(400);
    const tile = pointer.pitch;
    const origin = pointer.target(pointer.find('rl-sketch'), 0, 0);
    const toStage = ([x, y]: readonly [number, number]) => ({
      x: origin.x + x * tile,
      y: origin.y + y * tile,
    });
    await pointer.moveToPoint(toStage(HELLO[0][0]), 1000);
    const total = strokeLength(HELLO);
    await pointer.animate(3600, (t) => {
      const length = total * t;
      this._drawn.set(length);
      const tip = penAt(HELLO, length);
      if (tip) pointer.placeAt(toStage(tip));
    });
    await wait(500);
    pointer.setShape('arrow');
    const strip = pointer.find('.swatches');
    await pointer.moveTo(strip, 0.7, 0.5, 1100);
    await pointer.click(strip);
    this._swatch.set(PICKED_SWATCH);
  }
}
