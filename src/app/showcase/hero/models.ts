import { ScriptedPointer } from './scripted-pointer/scripted-pointer';
import { Scene } from './types';

export interface StagePoint {
  readonly x: number;
  readonly y: number;
}

export interface HeroScene {
  readonly id: Scene;
  prime(pointer: ScriptedPointer): void;
  play(pointer: ScriptedPointer): Promise<void>;
}
