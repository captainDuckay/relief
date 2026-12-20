import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ReliefButton, ReliefCard, ReliefIcon, ReliefText } from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { prefersReducedMotion, wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { CARET_BLINK_MS, HEADLINE, KEYSTROKE_JITTER_MS, KEYSTROKE_MIN_MS } from './constants';

@Component({
  selector: 'app-welcome-scene',
  imports: [ReliefButton, ReliefCard, ReliefIcon, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: WelcomeScene }],
  templateUrl: './welcome-scene.html',
  styleUrl: './welcome-scene.css',
})
export class WelcomeScene implements HeroScene {
  readonly id = 'welcome';

  protected readonly _headline = HEADLINE;
  protected readonly _typed = signal(prefersReducedMotion() ? HEADLINE.length : 0);
  protected readonly _caretOn = signal(true);

  readonly #blink = setInterval(() => this._caretOn.update((on) => !on), CARET_BLINK_MS);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.#blink));
  }

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('h1'), 0.75, 2.2);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    this._typed.set(0);
    while (pointer.alive && this._typed() < HEADLINE.length) {
      this._typed.update((n) => n + 1);
      await wait(KEYSTROKE_MIN_MS + Math.random() * KEYSTROKE_JITTER_MS);
    }
    await wait(700);
    const begin = pointer.find('.begin');
    await pointer.moveTo(begin, 0.5, 0.55, 1500);
    await pointer.click(begin);
  }
}
