import { Injectable, signal } from '@angular/core';
import { Assistance } from '../machine';

@Injectable()
export class DemoAssistance extends Assistance {
  readonly moreContrast = signal(false);
  readonly lessMotion = signal(false);
  readonly stickyKeys = signal(false);
  readonly slowKeys = signal(false);
  readonly screenReader = signal(false);
  readonly screenKeyboard = signal(false);
  readonly zoom = signal(1);
}
