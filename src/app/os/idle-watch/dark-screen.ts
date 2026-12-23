import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  viewChild,
} from '@angular/core';
import { Power } from '../machine/machine';
import { IdleWatch } from './idle-watch';

/** The screen while it is off: nothing at all, over everything, dialogs too. */
@Component({
  selector: 'app-dark-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dark-screen.html',
  styleUrl: './dark-screen.css',
})
export class DarkScreen {
  protected readonly _power = inject(Power);
  readonly #watch = inject(IdleWatch);
  private readonly cover = viewChild<ElementRef<HTMLElement>>('cover');

  /** A popover is the only thing that can cover an open dialog. */
  readonly #covering = afterRenderEffect(() => this.cover()?.nativeElement.showPopover?.());
}
