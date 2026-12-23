import { Injectable, signal } from '@angular/core';
import { SessionLock } from '../machine';

/** Nothing in a browser locks the desktop but the desktop itself. */
@Injectable()
export class DemoSessionLock extends SessionLock {
  readonly locked = signal(true);
}
