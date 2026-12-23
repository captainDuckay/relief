import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { ReliefWindow, ReliefWindowManager } from '../../../lib/relief';
import { fittedFrame } from '../apps/functions';
import { OpenProgram } from '../apps/models';
import { PROGRAM_CONTENT, Programs } from '../machine/machine';
import { WindowAsk } from '../machine/models';
import { DesktopPreferences } from '../preferences/desktop-preferences';
import { DesktopSession } from '../session/desktop-session';
import { SessionWindow } from '../session-window/session-window';
import { openingFrame, windowAround } from './functions';

/**
 * A window whose content another program draws. The frame is Relief; the
 * element with `data-surface` is where the program's surface goes, at exactly
 * the size `Programs.resize` was told.
 */
@Component({
  selector: 'app-program-window',
  imports: [ReliefWindow, SessionWindow, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './program-window.html',
  styleUrl: './program-window.css',
})
export class ProgramWindow {
  readonly open = input.required<OpenProgram>();

  readonly #programs = inject(Programs);
  readonly #session = inject(DesktopSession);
  readonly #preferences = inject(DesktopPreferences);
  readonly #manager = inject(ReliefWindowManager);
  private readonly frame = viewChild.required(ReliefWindow);
  /** What was asked before this window opened is not for it. */
  #lastAsk = this.#programs.asked();
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');

  protected readonly _content = inject(PROGRAM_CONTENT, { optional: true });
  protected readonly _contentInputs = computed(() => ({ window: this.open().window }));
  readonly #opening = computed(() => {
    this.open().id;
    return untracked(() => openingFrame(this.open().window, this.#preferences.pitch()));
  });
  protected readonly _frame = computed(() => fittedFrame(this.#opening(), this.#manager.size()));
  protected readonly _smallest = computed(() => {
    const { minWidth, minHeight } = this.open().window;
    return windowAround(minWidth, minHeight, this.#preferences.pitch());
  });

  readonly #surfaceFollowsWindow = (() => {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const surface = this.surface().nativeElement;
      if (this.#session.front() === this.open().id) surface.focus();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (!width || !height) return;
        this.#programs.resize(this.open().window.id, Math.floor(width), Math.floor(height));
      });
      observer.observe(surface);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    return true;
  })();

  readonly #doesAsAsked = effect(() => {
    const ask = this.#programs.asked();
    if (!ask) return;
    untracked(() => {
      if (ask.window === this.open().window.id && ask !== this.#lastAsk) this.#do(ask);
      this.#lastAsk = ask;
    });
  });

  #do({ wish }: WindowAsk): void {
    if (wish === 'move') this.frame().follow();
    else if (wish === 'minimize') this._minimize();
    else if (wish !== 'front') this.frame().place(wish === 'fill' ? 'full' : 'back');
  }

  protected _focus(focused: boolean): void {
    this.#programs.focus(focused ? this.open().window.id : null);
  }

  protected _close(): void {
    this.#session.close(this.open().id);
  }

  protected _minimize(): void {
    this.#session.minimize(this.open().id);
  }
}
