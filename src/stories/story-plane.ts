import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { ReliefContrast, ReliefHueName, ReliefSurface, ReliefTone } from '../lib/relief';

/** Wraps every story in a Relief plane, driven by the Storybook toolbar. */
@Component({
  selector: 'sb-plane',
  imports: [ReliefSurface],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rl-surface
      class="plane"
      fixed
      [class.bare]="sbBare()"
      [hue]="sbHue()"
      [tone]="sbTone()"
      [contrast]="sbContrast()"
      [pitch]="sbPitch()"
    >
      <ng-content />
    </rl-surface>
  `,
  styles: `
    /* On its own canvas a story fills the frame, so no strip of another tone
       shows below it; inside a docs page it is only as tall as it needs. */
    .plane {
      min-height: 100vh;
      padding: calc(var(--rl-u) * 12);
    }
    :host-context(.docs-story) .plane {
      min-height: calc(var(--rl-u) * 40);
    }
    .plane.bare {
      padding: 0;
      min-height: 100vh;
    }
  `,
})
export class StoryPlane {
  // Prefixed: Storybook also hands these props to the story's component.
  readonly sbHue = input<ReliefHueName>('violet');
  readonly sbTone = input<ReliefTone>('deep');
  readonly sbContrast = input<ReliefContrast>('standard');
  readonly sbPitch = input<number | undefined>(undefined);
  readonly sbBare = input(false, { transform: booleanAttribute });
}
