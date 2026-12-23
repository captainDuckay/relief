import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { ReliefTiles } from '../tiles/tiles';
import { drawSignal, signalWord } from './functions';

/** How strong a wireless signal is, as four rising bars. */
@Component({
  selector: 'rl-signal',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'img', '[attr.aria-label]': '_label()' },
  templateUrl: './signal.html',
  styleUrl: './signal.css',
})
export class ReliefSignal {
  /** From 0 to 100. */
  readonly strength = input.required({ transform: numberAttribute });
  /** What the signal belongs to, for screen readers, such as the network's name. */
  readonly label = input('Wireless');

  protected readonly _label = computed(() => `${this.label()}, ${signalWord(this.strength())}`);
  protected readonly _bitmap = computed(() => drawSignal(this.strength()));
}
