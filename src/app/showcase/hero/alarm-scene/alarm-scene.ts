import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ReliefCard, ReliefSwitch, ReliefText, ReliefTimePicker } from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { easeInOut, wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { HOURS_ON_DIAL, MINUTES_ON_DIAL, START_TIME, WAKE_TIME } from './constants';
import { clockText, dialPoint, wrapStep } from './functions';

@Component({
  selector: 'app-alarm-scene',
  imports: [ReliefCard, ReliefSwitch, ReliefText, ReliefTimePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: AlarmScene }],
  templateUrl: './alarm-scene.html',
  styleUrl: './alarm-scene.css',
})
export class AlarmScene implements HeroScene {
  readonly id = 'alarm';

  readonly #hour = signal<number>(START_TIME.hour);
  readonly #minute = signal<number>(START_TIME.minute);
  protected readonly _time = computed(() => clockText(this.#hour(), this.#minute()));
  protected readonly _on = signal(false);

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('.side'), 0.5, 0.2);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    this.#hour.set(START_TIME.hour);
    this.#minute.set(START_TIME.minute);
    this._on.set(false);
    const picker = pointer.find('rl-time-picker');
    const dial = pointer.find('rl-time-picker .dial');
    const nine = dialPoint(START_TIME.hour, HOURS_ON_DIAL);
    await pointer.moveTo(dial, nine.fx, nine.fy, 1400);
    await wait(250);
    await this.#wind(pointer, dial, START_TIME.hour, WAKE_TIME.hour, HOURS_ON_DIAL, 1500, (h) =>
      this.#hour.set(h === 0 ? HOURS_ON_DIAL : h),
    );
    await wait(500);
    const minutes = picker.querySelectorAll<HTMLElement>('.box')[1];
    await pointer.moveTo(minutes, 0.5, 0.55, 900);
    await pointer.click(minutes);
    minutes.click();
    await wait(450);
    const from = dialPoint(START_TIME.minute, MINUTES_ON_DIAL);
    await pointer.moveTo(dial, from.fx, from.fy, 1000);
    await wait(200);
    await this.#wind(
      pointer,
      dial,
      START_TIME.minute,
      WAKE_TIME.minute,
      MINUTES_ON_DIAL,
      1600,
      (m) => this.#minute.set(m),
    );
    await wait(500);
    const toggle = pointer.find('.alarm-switch');
    await pointer.moveTo(toggle, 0.2, 0.5, 1100);
    await pointer.click(toggle);
    this._on.set(true);
  }

  async #wind(
    pointer: ScriptedPointer,
    dial: HTMLElement,
    from: number,
    to: number,
    steps: number,
    duration: number,
    set: (value: number) => void,
  ): Promise<void> {
    let last = from;
    await pointer.animate(duration, (t) => {
      const value = from + (to - from) * easeInOut(t);
      const { fx, fy } = dialPoint(value, steps);
      pointer.place(dial, fx, fy);
      const whole = Math.round(value);
      if (whole === last) return;
      last = whole;
      set(wrapStep(whole, steps));
    });
  }
}
