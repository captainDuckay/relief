import { InjectionToken } from '@angular/core';
import { HeroScene, StagePoint } from './models';
import { Scene } from './types';

export const SCENES: readonly Scene[] = ['welcome', 'style', 'sound', 'paint', 'alarm', 'mail'];

export const HERO_SCENE = new InjectionToken<HeroScene>('HERO_SCENE');

export const FRAME_MS = 16;
export const FIRST_SCENE_DELAY_MS = 600;
export const SCENE_LEAD_IN_MS = 1200;
export const SCENE_HOLD_MS = 1800;
export const SCENE_EXIT_MS = 1100;
export const CAMERA_SETTLE_STEPS = 4;
export const CAMERA_SETTLE_STEP_MS = 20;
export const CAMERA_FOLLOW_RATE = 0.035;
export const CAMERA_AIM: StagePoint = { x: 0.5, y: 0.52 };
export const POINTER_START: StagePoint = { x: 40, y: 40 };
export const PRESS_MS = 160;
export const CLICK_HOLD_MS = 120;
