import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefScrollArea, ReliefText } from '../../../lib/relief';

@Component({
  selector: 'app-read-me',
  imports: [ReliefScrollArea, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './read-me.html',
  styleUrl: './read-me.css',
})
export class ReadMe {}
