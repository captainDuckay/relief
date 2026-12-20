import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { ReliefCard, ReliefSurface, ReliefTone } from '../../../lib/relief';

@Component({
  selector: 'app-showcase-window',
  imports: [ReliefCard, ReliefSurface],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.wide]': 'wide()' },
  templateUrl: './showcase-window.html',
  styleUrl: './showcase-window.css',
})
export class ShowcaseWindow {
  readonly title = input.required<string>();
  readonly tone = input.required<ReliefTone>();
  readonly wide = input(false, { transform: booleanAttribute });
}
