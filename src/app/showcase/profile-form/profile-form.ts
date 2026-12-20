import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
import { ReliefButton, ReliefCheckbox, ReliefTextField } from '../../../lib/relief';
import { INITIAL_PROFILE } from './constants';

@Component({
  selector: 'form[app-profile-form]',
  imports: [FormField, ReliefButton, ReliefCheckbox, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rl-stack', style: '--rl-gap: 6', '(submit)': '_onSubmit($event)' },
  templateUrl: './profile-form.html',
  styleUrl: './profile-form.css',
})
export class ProfileForm {
  readonly saveRequested = output();

  protected readonly _form = form(signal(INITIAL_PROFILE), (profile) => {
    required(profile.name, { message: 'Tell us your name' });
    required(profile.email, { message: 'An email address is needed' });
    email(profile.email, { message: 'That is not an email address' });
  });

  protected _onSubmit(event: Event): void {
    event.preventDefault();
    if (this._form().invalid()) {
      for (const field of [this._form.name, this._form.email]) field().markAsTouched();
      return;
    }
    this.saveRequested.emit();
  }
}
