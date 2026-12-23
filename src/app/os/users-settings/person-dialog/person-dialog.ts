import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReliefButton, ReliefDialog, ReliefTextField } from '../../../../lib/relief';
import { NewPerson } from '../../machine/models';
import { repeatProblem } from '../functions';

@Component({
  selector: 'app-person-dialog',
  imports: [ReliefButton, ReliefDialog, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-dialog.html',
  styleUrl: './person-dialog.css',
})
export class PersonDialog {
  readonly open = model(false);
  readonly described = output<NewPerson>();

  protected readonly _formId = 'new-person';
  protected readonly _name = signal('');
  protected readonly _password = signal('');
  protected readonly _again = signal('');
  protected readonly _problem = computed(() => repeatProblem(this._password(), this._again()));
  protected readonly _ready = computed(
    () => !!this._name().trim() && !!this._password() && this._password() === this._again(),
  );
  protected readonly _first = viewChild<ReliefTextField>('first');

  readonly #startOver = effect(() => {
    this.open();
    for (const field of [this._name, this._password, this._again]) field.set('');
  });

  protected _submit(event: Event): void {
    event.preventDefault();
    if (!this._ready()) return;
    const person = { name: this._name().trim(), password: this._password() };
    this.open.set(false);
    this.described.emit(person);
  }
}
