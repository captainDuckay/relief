import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefCamera, ReliefSurface, ReliefTiles, cursor } from '../../../lib/relief';
import { AlarmScene } from './alarm-scene/alarm-scene';
import {
  CAMERA_AIM,
  CAMERA_FOLLOW_RATE,
  CAMERA_SETTLE_STEPS,
  CAMERA_SETTLE_STEP_MS,
  FIRST_SCENE_DELAY_MS,
  FRAME_MS,
  HERO_SCENE,
  SCENES,
  SCENE_EXIT_MS,
  SCENE_HOLD_MS,
  SCENE_LEAD_IN_MS,
} from './constants';
import { cameraTurnFor, prefersReducedMotion, startingSceneIndex, wait } from './functions';
import { MailScene } from './mail-scene/mail-scene';
import { PaintScene } from './paint-scene/paint-scene';
import { ScriptedPointer } from './scripted-pointer/scripted-pointer';
import { SoundScene } from './sound-scene/sound-scene';
import { StyleScene } from './style-scene/style-scene';
import { Scene } from './types';
import { WelcomeScene } from './welcome-scene/welcome-scene';

@Component({
  selector: 'app-hero',
  imports: [
    AlarmScene,
    MailScene,
    PaintScene,
    ReliefSurface,
    ReliefTiles,
    SoundScene,
    StyleScene,
    WelcomeScene,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  readonly pitch = input(7);
  readonly tilt = input(true);

  protected readonly _scene = signal<Scene>('welcome');
  protected readonly _leaving = signal(false);
  readonly #turn = signal<ReliefCamera>('tilt-left');
  protected readonly _camera = computed<ReliefCamera>(() => (this.tilt() ? this.#turn() : 'flat'));
  protected readonly _cameraX = signal(0);
  protected readonly _cameraY = signal(0);

  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly pointerTiles = viewChild('pointer', { read: ElementRef<HTMLElement> });
  private readonly pointerView = viewChild('pointer', { read: ReliefTiles });
  private readonly sceneView = viewChild(HERO_SCENE);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly #pointer = new ScriptedPointer(
    () => this.stage()?.nativeElement,
    () => this.pointerTiles()?.nativeElement,
    () => this.pointerView()?.lastGeometry?.cssTile ?? this.pitch(),
  );
  protected readonly _pointerBitmap = computed(() => cursor(this.#pointer.shape()));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#pointer.stop());
    if (prefersReducedMotion()) return;
    setTimeout(() => this.#direct(), FIRST_SCENE_DELAY_MS);
    const follow = () => {
      if (!this.#pointer.alive) return;
      this.#followPointer(CAMERA_FOLLOW_RATE);
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }

  #followPointer(amount: number): void {
    const pointer = this.pointerTiles()?.nativeElement;
    if (!pointer || !this.tilt()) {
      this._cameraX.set(0);
      this._cameraY.set(0);
      return;
    }
    const frame = this.#host.nativeElement.getBoundingClientRect();
    const p = pointer.getBoundingClientRect();
    if (!frame.width || !p.width) return;
    const ex = frame.left + frame.width * CAMERA_AIM.x - (p.left + p.width / 2);
    const ey = frame.top + frame.height * CAMERA_AIM.y - (p.top + p.height / 2);
    this._cameraX.update((x) => x + ex * amount);
    this._cameraY.update((y) => y + ey * amount);
  }

  async #direct(): Promise<void> {
    const pointer = this.#pointer;
    let index = startingSceneIndex(typeof location === 'undefined' ? '' : location.search);
    while (pointer.alive) {
      const id = SCENES[index % SCENES.length];
      this.#turn.set(cameraTurnFor(index, SCENES.length));
      this._scene.set(id);
      this._leaving.set(false);
      while (pointer.alive && this.sceneView()?.id !== id) await wait(FRAME_MS);
      const scene = this.sceneView();
      scene?.prime(pointer);
      for (let i = 0; i < CAMERA_SETTLE_STEPS; i++) {
        this.#followPointer(1);
        await wait(CAMERA_SETTLE_STEP_MS);
      }
      await wait(SCENE_LEAD_IN_MS);
      // A scene loses its elements when the hero is torn down mid-play.
      await scene?.play(pointer).catch(() => undefined);
      pointer.setShape('arrow');
      await wait(SCENE_HOLD_MS);
      this._leaving.set(true);
      await wait(SCENE_EXIT_MS);
      index++;
    }
  }
}
