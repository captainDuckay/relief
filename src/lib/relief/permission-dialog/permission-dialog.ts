import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { IconName } from '../core/icons';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefIcon } from '../icon/icon';
import { ReliefProgramPicture } from '../program-picture/program-picture';
import { ReliefText } from '../text/text';
import { PermissionAnswer } from './types';

/**
 * A program wants something it needs leave for: the camera, the microphone,
 * where the computer is. The answer is no, only this time, or from now on.
 * Leaving the dialog without an answer is a no.
 */
@Component({
  selector: 'rl-permission-dialog',
  imports: [ReliefDialog, ReliefProgramPicture, ReliefIcon, ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './permission-dialog.html',
  styleUrl: './permission-dialog.css',
})
export class ReliefPermissionDialog {
  readonly open = model(false);
  /** The question: "Let Web use the camera?" */
  readonly title = input.required<string>();
  /** What the program would be able to do, in one sentence. */
  readonly message = input('');
  readonly detail = input('');
  /** What it wants to use. */
  readonly icon = input<IconName>('lock');
  /** The address of the asking program's own icon, shown as it is beside `icon`. */
  readonly picture = input('');
  /** Offers to allow it for now only. */
  readonly onceLabel = input('Only This Time');
  readonly width = input(260, { transform: numberAttribute });
  readonly answered = output<PermissionAnswer>();

  protected _onOpenChange(open: boolean): void {
    if (!open) this._answer('deny');
  }

  protected _answer(answer: PermissionAnswer): void {
    if (!this.open()) return;
    this.open.set(false);
    this.answered.emit(answer);
  }
}
