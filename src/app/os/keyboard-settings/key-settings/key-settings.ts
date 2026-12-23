import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReliefButton, ReliefKeyRecorder, ReliefText } from '../../../../lib/relief';
import { COMMANDS } from '../../commands/constants';
import { KeyChoices } from '../../preferences/key-choices';
import { keyGroups } from '../functions';

/** Gives the desktop's commands other keys. */
@Component({
  selector: 'app-key-settings',
  imports: [ReliefButton, ReliefKeyRecorder, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './key-settings.html',
  styleUrls: ['../../system-settings/pane.css', './key-settings.css'],
})
export class KeySettings {
  protected readonly _choices = inject(KeyChoices);
  protected readonly _groups = computed(() => {
    const keys = this._choices.keys();
    const shared = this._choices.shared();
    return keyGroups(
      COMMANDS.filter(({ id }) => keys.has(id)),
      ({ id, label }) => ({
        id,
        label: label.replace('…', ''),
        keys: keys.get(id) ?? '',
        shared: shared.get(id) ?? '',
        changed: this._choices.isChanged(id),
      }),
    );
  });
}
