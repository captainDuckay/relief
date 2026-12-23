import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  output,
} from '@angular/core';
import { bigIcon } from '../core/big-icons';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefSlider } from '../slider/slider';
import { ReliefProgress } from '../progress/progress';
import { ReliefProgramPicture } from '../program-picture/program-picture';
import { ReliefText } from '../text/text';
import { ReliefTiles } from '../tiles/tiles';

const TRACK_LENGTH = 104;

/**
 * What is playing, and the buttons to pause it or go to the next: for a
 * control centre, whichever program plays. The cover or the program's icon is
 * shown as it is.
 */
@Component({
  selector: 'rl-media-controls',
  imports: [
    ReliefProgramPicture,
    ReliefSlider,
    ReliefTiles,
    ReliefText,
    ReliefProgress,
    ReliefIconButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'title()' },
  templateUrl: './media-controls.html',
  styleUrl: './media-controls.css',
})
export class ReliefMediaControls {
  readonly title = input.required<string>();
  /** Who made it, or the program that plays it. */
  readonly artist = input('');
  /** The address of a cover or of the program's own icon. */
  readonly picture = input('');
  readonly playing = input(false, { transform: booleanAttribute });
  /** How far it has come, from 0 to 100; null for something without an end, such as radio. */
  readonly progress = input<number | null>(null);
  readonly canPrevious = input(true, { transform: booleanAttribute });
  readonly canNext = input(true, { transform: booleanAttribute });
  /** Another place in it can be gone to; with a `progress`, that is a slider. */
  readonly canSeek = input(false, { transform: booleanAttribute });
  /** What plays can be shown, by pressing its name. */
  readonly canShow = input(false, { transform: booleanAttribute });
  /** Play when paused, pause when playing. */
  readonly toggled = output<void>();
  readonly previous = output<void>();
  readonly next = output<void>();
  /** Where to go to, from 0 to 100. */
  readonly sought = output<number>();
  /** The person wants to see what plays it. */
  readonly shown = output<void>();

  protected readonly _played = computed(() => {
    const progress = this.progress();
    return progress === null ? null : progress / 100;
  });
  protected readonly _trackLength = TRACK_LENGTH;
  protected readonly _fallback = bigIcon('music');
  protected readonly _toggle = computed(() =>
    this.playing()
      ? ({ icon: 'pause', label: 'Pause' } as const)
      : ({ icon: 'play', label: 'Play' } as const),
  );
}
