import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReliefCandidates } from '../../../lib/relief';
import { InputMethod } from '../machine/machine';

/** The choices for a word that is being typed, under the text field or program it is typed in. */
@Component({
  selector: 'app-input-method',
  imports: [ReliefCandidates],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './input-method.html',
})
export class InputMethodList {
  protected readonly _method = inject(InputMethod);
}
