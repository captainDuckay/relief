import { ChangeDetectionStrategy, Component, model, output } from '@angular/core';
import { ReliefButton, ReliefCheckbox, ReliefTextField } from '../../../lib/relief';

@Component({
  selector: 'form[app-general-form]',
  imports: [ReliefButton, ReliefCheckbox, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(submit)': '_onSubmit($event)' },
  templateUrl: './general-form.html',
  styleUrl: './general-form.css',
})
export class GeneralForm {
  readonly name = model.required<string>();
  readonly email = model.required<string>();
  readonly updates = model.required<boolean>();
  readonly saved = output();

  protected _onSubmit(event: Event): void {
    event.preventDefault();
    this.saved.emit();
  }
}
