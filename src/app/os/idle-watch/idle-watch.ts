import { DOCUMENT, DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { Power } from '../machine/machine';
import { DesktopSession } from '../session/desktop-session';
import { IDLE_MINUTE_MS, USES } from './constants';
import { timeLeft } from './functions';

/**
 * Locks the desktop and turns the screen off when nobody has touched the
 * computer for a while, unless something such as a film keeps it on. The
 * first touch only turns the screen on again.
 */
@Injectable()
export class IdleWatch {
  readonly #document = inject(DOCUMENT);
  readonly #power = inject(Power);
  readonly #session = inject(DesktopSession);
  readonly #minuteMs = inject(IDLE_MINUTE_MS);
  #lastUsed = Date.now();
  #pointer = '';
  #timer: ReturnType<typeof setTimeout> | undefined;

  readonly #counting = effect((onCleanup) => {
    const minutes = this.#power.darkAfter();
    const stays = this.#power.screenOff() || this.#power.keepsAwake().length > 0;
    if (stays) return;
    this.#lastUsed = Date.now();
    this.#wait(minutes);
    onCleanup(() => clearTimeout(this.#timer));
  });

  readonly #watching = (() => {
    const onUse = (event: Event) => this.#onUse(event);
    const options = { capture: true, passive: false };
    for (const use of USES) this.#document.addEventListener(use, onUse, options);
    inject(DestroyRef).onDestroy(() => {
      for (const use of USES) this.#document.removeEventListener(use, onUse, options);
    });
    return true;
  })();

  #wait(minutes: number): void {
    const left = timeLeft(this.#lastUsed, Date.now(), minutes, this.#minuteMs);
    if (left === null) return;
    this.#timer = setTimeout(() => {
      if (timeLeft(this.#lastUsed, Date.now(), minutes, this.#minuteMs) === 0) this.#goDark();
      else this.#wait(minutes);
    }, left);
  }

  #goDark(): void {
    if (!this.#session.locked()) this.#session.lock();
    this.#power.screenOff.set(true);
  }

  #onUse(event: Event): void {
    if (event.type === 'pointermove' && !this.#moved(event as PointerEvent)) return;
    this.#lastUsed = Date.now();
    if (!untracked(this.#power.screenOff)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.#power.screenOff.set(false);
  }

  /** A browser also tells of a pointer that lies still when something appears beneath it. */
  #moved({ screenX, screenY }: PointerEvent): boolean {
    const pointer = `${screenX},${screenY}`;
    const moved = pointer !== this.#pointer;
    this.#pointer = pointer;
    return moved;
  }
}
