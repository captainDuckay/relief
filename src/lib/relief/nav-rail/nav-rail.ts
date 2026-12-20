import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  model,
  viewChildren,
} from '@angular/core';
import { navRailFocusIndex } from './functions';
import { NavDestination } from './models';
import { ReliefNavRailDestination } from './nav-rail-destination/nav-rail-destination';
import { NavRailLayout } from './types';

/**
 * Navigation between destinations: each an icon in a pill with its label
 * below, the current one filled. A rail down the edge of a wide screen, or
 * (layout="bar") a navigation bar along the bottom of a narrow one.
 */
@Component({
  selector: 'nav[rl-nav-rail]',
  imports: [ReliefNavRailDestination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.bar]': 'layout() === "bar"',
    '[attr.aria-label]': 'label()',
    '(keydown)': '_onKeydown($event)',
  },
  templateUrl: './nav-rail.html',
  styleUrl: './nav-rail.css',
})
export class ReliefNavRail {
  readonly destinations = input<readonly NavDestination[]>([]);
  readonly selected = model('');
  readonly label = input('Main');
  /** A rail down the edge of a wide screen, or a bar along the bottom of a narrow one. */
  readonly layout = input<NavRailLayout>('rail');

  protected readonly _destinationButtons = viewChildren(ReliefNavRailDestination, {
    read: ElementRef,
  });

  protected _onKeydown(event: KeyboardEvent): void {
    const buttons: HTMLButtonElement[] = this._destinationButtons().map((ref) => ref.nativeElement);
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = navRailFocusIndex(event.key, this.layout(), at, buttons.length);
    if (next === null) return;
    event.preventDefault();
    buttons[next].focus();
  }
}
