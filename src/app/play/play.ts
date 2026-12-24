import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefSurface, ReliefText } from '../../lib/relief';
import { BrickBox } from './brick-box/brick-box';
import { Island } from './island/island';
import { Lens } from './lens/lens';
import { Moss } from './moss/moss';
import { MusicBox } from './music-box/music-box';
import { SandBox } from './sand-box/sand-box';
import { Town } from './town/town';
import { Workshop } from './workshop/workshop';

/** Eight answers to one question: what else could a tile be? */
@Component({
  selector: 'app-play',
  imports: [
    BrickBox,
    Island,
    Lens,
    Moss,
    MusicBox,
    ReliefSurface,
    ReliefText,
    SandBox,
    Town,
    Workshop,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './play.html',
  styleUrl: './play.css',
})
export class Play {}
