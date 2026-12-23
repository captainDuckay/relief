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
import { ReliefButton, ReliefDialog, ReliefText, ReliefTextField } from '../../../../lib/relief';

/** Asks for the name of a network that does not say it. The password comes after, from the computer. */
@Component({
  selector: 'app-hidden-network-dialog',
  imports: [ReliefButton, ReliefDialog, ReliefText, ReliefTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hidden-network-dialog.html',
  styleUrl: './hidden-network-dialog.css',
})
export class HiddenNetworkDialog {
  readonly open = model(false);
  readonly named = output<string>();

  protected readonly _formId = 'hidden-network';
  protected readonly _name = signal('');
  protected readonly _ready = computed(() => !!this._name().trim());
  protected readonly _first = viewChild<ReliefTextField>('first');

  readonly #startOver = effect(() => {
    if (this.open()) this._name.set('');
  });

  protected _submit(event: Event): void {
    event.preventDefault();
    if (!this._ready()) return;
    this.open.set(false);
    this.named.emit(this._name().trim());
  }
}
