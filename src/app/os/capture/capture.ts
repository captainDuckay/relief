import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { DesktopCommands } from '../commands/desktop-commands';
import { CaptureLayer } from './capture-layer/capture-layer';
import { CAPTURE_KEY } from './constants';
import { ScreenCapture } from './screen-capture';

/** Brings the tools for pictures and recordings to the screen when they are asked for. */
@Component({
  selector: 'app-capture',
  imports: [CaptureLayer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keyup)': '_onKeyUp($event)' },
  template: '@if (_capture.open()) { <app-capture-layer /> }',
})
export class CaptureTools {
  protected readonly _capture = inject(ScreenCapture);
  readonly #commands = inject(DesktopCommands);

  readonly #commandsProvided = inject(DestroyRef).onDestroy(
    (() => {
      const removals = [
        this.#commands.provide('screenshot', { run: () => this._capture.show('picture') }),
        this.#commands.provide('record', { run: () => this._capture.show('recording') }),
      ];
      return () => removals.forEach((remove) => remove());
    })(),
  );

  /** On keyup: some systems never tell a page that this key went down. */
  protected _onKeyUp({ key }: KeyboardEvent): void {
    if (key === CAPTURE_KEY) this.#commands.run('screenshot');
  }
}
