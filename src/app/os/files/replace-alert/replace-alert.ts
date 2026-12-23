import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { ReliefAlert, ReliefButton } from '../../../../lib/relief';

/** Asks before a file is written over. */
@Component({
  selector: 'app-replace-alert',
  imports: [ReliefAlert, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './replace-alert.html',
})
export class ReplaceAlert {
  /** The name of the file that is in the way; empty while there is none. */
  readonly name = input.required<string>();
  readonly replaced = output<void>();
  readonly kept = output<void>();

  /** The last one stays, so that the alert keeps its words while it closes. */
  protected readonly _name = linkedSignal<string, string>({
    source: this.name,
    computation: (name, previous) => name || (previous?.value ?? ''),
  });
}
