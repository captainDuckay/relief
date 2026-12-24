import { ChangeDetectionStrategy, Component } from '@angular/core';
import { pageFromQuery } from './functions';
import { Os } from './os/os';
import { Play } from './play/play';
import { Settings } from './settings/settings';
import { Showcase } from './showcase/showcase';

@Component({
  selector: 'app-root',
  imports: [Showcase, Settings, Os, Play],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  protected readonly _page = pageFromQuery(typeof location === 'undefined' ? '' : location.search);
}
