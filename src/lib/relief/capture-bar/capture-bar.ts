import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { ReliefButton } from '../button/button';
import { ReliefCard } from '../card/card';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefMenu } from '../menu/menu';
import { MenuItem } from '../menu/models';
import { ReliefSegmented } from '../segmented/segmented';
import { ReliefSwitch } from '../switch/switch';
import { DEFAULT_CAPTURE, KIND_OPTIONS, SUBJECT_OPTIONS } from './constants';
import { canCapture, confirmLabel, delayLabel, delayMenu, windowMenu } from './functions';
import { CaptureOptions, CaptureWindow } from './models';
import { CaptureKind, CaptureSubject } from './types';

/**
 * The bar for taking pictures and recordings of the screen: what to show,
 * whether it moves, and when. It only collects the answers; whoever opened
 * it takes the picture when `captured` says so. A window is chosen from the
 * list, or by whoever opened it when one is pointed at.
 */
@Component({
  selector: 'rl-capture-bar',
  imports: [ReliefCard, ReliefSegmented, ReliefSwitch, ReliefMenu, ReliefButton, ReliefIconButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-label': 'Take a picture of the screen',
    '(keydown.escape)': 'closed.emit()',
  },
  templateUrl: './capture-bar.html',
  styleUrl: './capture-bar.css',
})
export class ReliefCaptureBar {
  readonly options = model<CaptureOptions>(DEFAULT_CAPTURE);
  /** The windows to choose from, the one used last first. */
  readonly windows = input<readonly CaptureWindow[]>([]);
  readonly captured = output<CaptureOptions>();
  readonly closed = output<void>();

  private readonly confirm = viewChild.required<unknown, ElementRef<HTMLElement>>('confirm', {
    read: ElementRef,
  });

  protected readonly _subjects = SUBJECT_OPTIONS;
  protected readonly _kinds = KIND_OPTIONS;
  protected readonly _delay = computed(() => delayLabel(this.options().delay));
  protected readonly _delays = computed(() => delayMenu(this.options().delay));
  protected readonly _windowMenu = computed(() =>
    windowMenu(this.windows(), this.options().window),
  );
  protected readonly _window = computed(
    () => this.windows().find(({ id }) => id === this.options().window)?.label ?? 'Which window',
  );
  protected readonly _confirm = computed(() => confirmLabel(this.options()));
  protected readonly _canCapture = computed(() => canCapture(this.options(), this.windows()));

  /** Moves focus to the button that takes it, so that Enter is enough. */
  focus(): void {
    this.confirm().nativeElement.focus();
  }

  protected _setSubject(subject: string): void {
    this.#change({ subject: subject as CaptureSubject });
  }

  protected _setKind(kind: string): void {
    this.#change({ kind: kind as CaptureKind });
  }

  protected _setPointer(pointer: boolean): void {
    this.#change({ pointer });
  }

  protected _setDelay({ value }: MenuItem): void {
    this.#change({ delay: Number(value) });
  }

  protected _setWindow({ value }: MenuItem): void {
    this.#change({ window: value ?? '' });
  }

  protected _capture(): void {
    if (this._canCapture()) this.captured.emit(this.options());
  }

  #change(change: Partial<CaptureOptions>): void {
    this.options.update((options) => ({ ...options, ...change }));
  }
}
