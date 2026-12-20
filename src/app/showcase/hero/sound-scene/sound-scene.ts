import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ReliefCard,
  ReliefIcon,
  ReliefProgress,
  ReliefRadioGroup,
  ReliefSlider,
  ReliefSwitch,
} from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { easeInOut, wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { ALERT_OPTIONS, START_VOLUME, TARGET_VOLUME } from './constants';
import { volumeHandle } from './functions';

@Component({
  selector: 'app-sound-scene',
  imports: [ReliefCard, ReliefIcon, ReliefProgress, ReliefRadioGroup, ReliefSlider, ReliefSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: SoundScene }],
  templateUrl: './sound-scene.html',
  styleUrl: './sound-scene.css',
})
export class SoundScene implements HeroScene {
  readonly id = 'sound';

  protected readonly _alertOptions = ALERT_OPTIONS;
  protected readonly _volume = signal(START_VOLUME);
  protected readonly _chime = signal(false);
  protected readonly _alert = signal('bell');

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('.sound-body'), 0.1, 0.2);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    this._volume.set(START_VOLUME);
    this._chime.set(false);
    this._alert.set('bell');
    const slider = pointer.find('.volume');
    const track = pointer.find('.volume rl-tiles');
    const handle = volumeHandle(START_VOLUME);
    await pointer.moveTo(track, handle.x, handle.y, 1400);
    await pointer.press(slider);
    await pointer.animate(1600, (t) => {
      this._volume.set(Math.round(START_VOLUME + (TARGET_VOLUME - START_VOLUME) * easeInOut(t)));
      const { x, y } = volumeHandle(this._volume());
      pointer.place(track, x, y);
    });
    pointer.release(slider);
    await wait(500);
    const toggle = pointer.find('.chime');
    await pointer.moveTo(toggle, 0.12, 0.5, 1000);
    await pointer.click(toggle);
    this._chime.set(true);
    await wait(600);
    const drop = pointer.findAll('.alerts label')[1];
    await pointer.moveTo(drop, 0.06, 0.5, 1000);
    await pointer.click(drop);
    this._alert.set('drop');
  }
}
