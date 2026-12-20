import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefText } from '../../../lib/relief';

@Component({
  selector: 'app-type-specimen',
  imports: [ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './type-specimen.html',
  styleUrl: './type-specimen.css',
})
export class TypeSpecimen {}
