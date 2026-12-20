import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ShortcutGroup } from '../../shortcuts/models';
import { ReliefText } from '../../text/text';
import { ReliefShortcutRow } from '../shortcut-row/shortcut-row';

/** A heading and the shortcuts under it. */
@Component({
  selector: 'section[rl-shortcut-group]',
  imports: [ReliefText, ReliefShortcutRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shortcut-group.html',
  styleUrl: './shortcut-group.css',
})
export class ReliefShortcutGroup {
  readonly group = input.required<ShortcutGroup>();
}
