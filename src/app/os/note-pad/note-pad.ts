import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
} from '@angular/core';
import {
  ReliefScrollArea,
  ReliefText,
  ReliefTextArea,
} from '../../../lib/relief';
import { DesktopCommands } from '../commands/desktop-commands';
import { DesktopSession } from '../session/desktop-session';
import { wordCountLabel } from './functions';
import { NoteDocument } from './note-document';

@Component({
  selector: 'app-note-pad',
  imports: [ReliefScrollArea, ReliefTextArea, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './note-pad.html',
  styleUrl: './note-pad.css',
})
export class NotePad {
  protected readonly _note = inject(NoteDocument);
  readonly #session = inject(DesktopSession);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly _words = computed(() =>
    wordCountLabel(this._note.words()),
  );

  constructor() {
    const commands = inject(DesktopCommands);
    const removals = [
      commands.provide('save', { run: () => this.#save() }, 'notepad'),
      commands.provide(
        'save-as',
        { run: () => this.#session.showFileDialog('save') },
        'notepad',
      ),
      commands.provide(
        'select-all',
        { run: () => this.#selectAll() },
        'notepad',
      ),
    ];
    inject(DestroyRef).onDestroy(() => removals.forEach((remove) => remove()));
  }

  #save(): void {
    const file = this._note.file();
    if (file) this._note.saveTo(file.parent, file.name);
    else this.#session.showFileDialog('save');
  }

  #selectAll(): void {
    const field = this.#host.querySelector('textarea');
    field?.focus();
    field?.select();
  }
}
