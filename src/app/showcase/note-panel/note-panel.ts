import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ReliefButtonGroup,
  ReliefFab,
  ReliefIconButton,
  ReliefText,
  ReliefToolbar,
} from '../../../lib/relief';
import { NOTE_STATES } from './constants';

@Component({
  selector: 'app-note-panel',
  imports: [ReliefButtonGroup, ReliefFab, ReliefIconButton, ReliefText, ReliefToolbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './note-panel.html',
  styleUrl: './note-panel.css',
})
export class NotePanel {
  protected readonly _states = NOTE_STATES;
  protected readonly _state = signal('draft');
  protected readonly _starred = signal(false);
}
