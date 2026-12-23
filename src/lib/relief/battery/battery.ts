import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { ReliefTiles } from '../tiles/tiles';
import { batteryLabel, drawBattery } from './functions';

/** How full the battery is, as an icon for the menu bar; a bolt while it charges. */
@Component({
  selector: 'rl-battery',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'img', '[attr.aria-label]': '_label()' },
  templateUrl: './battery.html',
  styleUrl: './battery.css',
})
export class ReliefBattery {
  /** From 0 to 100. */
  readonly level = input.required({ transform: numberAttribute });
  readonly charging = input(false, { transform: booleanAttribute });

  protected readonly _label = computed(() => batteryLabel(this.level(), this.charging()));
  protected readonly _bitmap = computed(() => drawBattery(this.level(), this.charging()));
}
