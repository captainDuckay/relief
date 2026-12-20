import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { ReliefIconButton, ReliefText } from '../../../lib/relief';
import { FileSystem } from '../files/file-system';

@Component({
  selector: 'app-finder-toolbar',
  imports: [ReliefIconButton, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'toolbar', 'aria-label': 'Relief HD' },
  templateUrl: './finder-toolbar.html',
  styleUrl: './finder-toolbar.css',
})
export class FinderToolbar {
  readonly #files = inject(FileSystem);

  protected readonly _enclosing = this.#files.enclosingFolder;
  protected readonly _path = computed(() =>
    this.#files.folderPath().join(' : '),
  );
  protected readonly _upLabel = computed(() => {
    const enclosing = this._enclosing();
    return enclosing ? `Up to ${this.#files.nameOf(enclosing)}` : 'Up';
  });

  protected _goUp(): void {
    const enclosing = this._enclosing();
    if (enclosing) this.#files.show(enclosing);
  }
}
