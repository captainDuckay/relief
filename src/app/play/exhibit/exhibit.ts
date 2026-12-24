import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';
import {
  Bitmap,
  PixelPoint,
  PixelSize,
  ReliefContrast,
  ReliefHueName,
  ReliefIconButton,
  ReliefSurface,
  ReliefText,
  ReliefTiles,
  ReliefTone,
} from '../../../lib/relief';
import { pitchOnScreen } from '../functions';
import { StageLayer, StageStroke } from '../models';
import { Stage } from '../stage/stage';

/** A small square at the height of the first line's letters. */
const MARK = new Bitmap(3, 8).fillRect(0, 3, 3, 3);

/** A toy on its stage, beside a few words about it, its controls and what it could become. */
@Component({
  selector: 'section[app-exhibit]',
  imports: [ReliefIconButton, ReliefSurface, ReliefText, ReliefTiles, Stage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './exhibit.html',
  styleUrl: './exhibit.css',
  host: { '[attr.aria-label]': 'heading()' },
})
export class Exhibit {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  /** What the idea could be used for. */
  readonly uses = input.required<readonly string[]>();
  readonly hue = input.required<ReliefHueName>();
  readonly tone = input<ReliefTone>('deep');
  readonly contrast = input<ReliefContrast>('standard');
  readonly stagePitch = input(4, { transform: numberAttribute });
  readonly framesPerSecond = input(20, { transform: numberAttribute });
  readonly layers = input.required<readonly StageLayer[]>();
  readonly label = input.required<string>();
  /** A toy that only moves when it is touched has nothing to pause. */
  readonly still = input(false, { transform: booleanAttribute });
  readonly playing = model(true);

  readonly resized = output<PixelSize>();
  readonly ticked = output<void>();
  readonly stroked = output<StageStroke>();
  readonly hovered = output<PixelPoint | null>();

  protected readonly _pitch = computed(() =>
    pitchOnScreen(this.stagePitch(), typeof window === 'undefined' ? Infinity : window.innerWidth),
  );
  protected readonly _mark = MARK;
  protected readonly _pauseLabel = computed(
    () => `${this.playing() ? 'Pause' : 'Play'} ${this.heading()}`,
  );
}
