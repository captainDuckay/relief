import { ChangeDetectionStrategy, Component } from '@angular/core';
import { pageFromQuery } from './functions';
import { Play } from './play/play';
import { Settings } from './settings/settings';
import { Showcase } from './showcase/showcase';

@Component({
  selector: 'app-root',
  imports: [Showcase, Settings, Play],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  protected readonly _page = pageFromQuery(typeof location === 'undefined' ? '' : location.search);
}
