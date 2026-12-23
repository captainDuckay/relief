import { Injectable, signal } from '@angular/core';
import { ProgramLook } from '../machine';
import { DesktopLook } from '../models';

/** The demo's programs go dark with the desktop, and take its colour for their buttons. */
@Injectable()
export class DemoProgramLook extends ProgramLook {
  readonly #look = signal<DesktopLook>({
    dark: false,
    accent: '',
    moreContrast: false,
    lessMotion: false,
  });

  readonly look = this.#look.asReadonly();

  follow(look: DesktopLook): void {
    this.#look.set(look);
  }
}
