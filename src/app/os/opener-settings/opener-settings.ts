import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefRadioGroup, ReliefText } from '../../../lib/relief';
import { Openers } from '../machine/machine';
import { namedOptions } from '../system-settings/functions';
import { ProgramRules } from './program-rules/program-rules';

@Component({
  selector: 'app-opener-settings',
  imports: [ProgramRules, ReliefRadioGroup, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './opener-settings.html',
  styleUrl: '../system-settings/pane.css',
})
export class OpenerSettings {
  protected readonly _openers = inject(Openers);
  protected readonly _kinds = computed(() =>
    this._openers.kinds().map((kind) => ({ ...kind, options: namedOptions(kind.programs) })),
  );
}
