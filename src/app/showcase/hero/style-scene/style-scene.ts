import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MenuItem, ReliefCard, ReliefIcon, ReliefMenu, ReliefText } from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { INVERSE_STYLE, STYLE_ITEMS } from './constants';

@Component({
  selector: 'app-style-scene',
  imports: [ReliefCard, ReliefIcon, ReliefMenu, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: StyleScene }],
  templateUrl: './style-scene.html',
  styleUrl: './style-scene.css',
})
export class StyleScene implements HeroScene {
  readonly id = 'style';

  protected readonly _styleItems = STYLE_ITEMS;
  protected readonly _inverse = signal(false);

  protected _onStyle(item: MenuItem): void {
    this._inverse.set(item.value === INVERSE_STYLE);
  }

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('.note-text'), 0.6, 1.2);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    this._inverse.set(false);
    await wait(500);
    const trigger = pointer.find('.style-menu .trigger');
    await pointer.moveTo(trigger, 0.5, 0.6, 1300);
    await pointer.press(trigger);
    trigger.click();
    await wait(450);
    const items = pointer.findAll('.style-menu .item');
    const inverse = items[2];
    for (const [i, item] of items.entries()) {
      await pointer.moveTo(item, 0.35, 0.5, i === 0 ? 500 : 380);
      item.dispatchEvent(new PointerEvent('pointerenter'));
      if (item === inverse) break;
      await wait(220);
    }
    await wait(350);
    pointer.release(trigger);
    inverse?.click();
    await wait(300);
  }
}
