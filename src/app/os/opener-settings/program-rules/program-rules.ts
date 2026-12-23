import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefProgramPicture, ReliefSwitch, ReliefText } from '../../../../lib/relief';
import { ProgramRules as Rules } from '../../machine/machine';
import { USE_LABELS } from '../constants';

/** What every program may use, and whether it starts by itself. */
@Component({
  selector: 'app-program-rules',
  imports: [ReliefProgramPicture, ReliefSwitch, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './program-rules.html',
  styleUrls: ['../../system-settings/pane.css', './program-rules.css'],
})
export class ProgramRules {
  protected readonly _rules = inject(Rules);
  protected readonly _labels = USE_LABELS;
}
