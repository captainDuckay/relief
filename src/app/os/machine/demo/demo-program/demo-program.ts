import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DEMO_PROGRAMS } from '../constants';
import { DemoProgramLook } from '../demo-program-look';
import { DemoPrograms } from '../demo-programs';
import { ProgramWindow } from '../../models';

/**
 * Plays another program. It looks nothing like Relief on purpose: the desktop
 * has no say in what programs draw.
 */
@Component({
  selector: 'app-demo-program',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.dark]': '_look.look().dark',
    '[style.--accent]': '_look.look().accent',
    '[attr.data-program]': 'window().program',
    '(keydown.escape)': '_programs.setFullscreen(window().id, false)',
  },
  templateUrl: './demo-program.html',
  styleUrl: './demo-program.css',
})
export class DemoProgram {
  readonly window = input.required<ProgramWindow>();

  protected readonly _programs = inject(DemoPrograms);
  protected readonly _look = inject(DemoProgramLook);
  #filled = false;

  protected readonly _filming = computed(() => this._programs.filming().includes(this.window().id));
  protected readonly _picture = computed(
    () => DEMO_PROGRAMS.find(({ id }) => id === this.window().program)?.picture,
  );

  protected _fill(): void {
    this.#filled = !this.#filled;
    this._programs.ask(this.window().id, this.#filled ? 'fill' : 'back');
  }
}
