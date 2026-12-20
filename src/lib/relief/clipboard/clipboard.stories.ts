import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefFileList } from '../file-list/file-list';
import { FileEntry } from '../file-list/models';
import { ReliefShortcuts } from '../shortcuts/shortcuts';
import { ReliefText } from '../text/text';
import { ReliefClipboard } from './clipboard';
import { ReliefClipboardViewer } from './clipboard-viewer/clipboard-viewer';
import { ClipboardItem } from './models';

const documents: FileEntry[] = [
  { id: 'report', name: 'Report', icon: 'document', kind: 'Text document', size: 12 },
  { id: 'moonrise', name: 'Moonrise', icon: 'sun', kind: 'Picture', size: 96 },
  { id: 'tune', name: 'Tune', icon: 'volume', kind: 'Sound', size: 40 },
];

const toItem = (file: FileEntry): ClipboardItem => ({
  id: file.id,
  label: file.name,
  icon: file.icon,
  kind: file.kind,
  data: file,
});

/** Two folders and the clipboard between them, with ⌘X, ⌘C and ⌘V. */
@Component({
  selector: 'sb-clipboard-demo',
  imports: [ReliefFileList, ReliefButton, ReliefText, ReliefClipboardViewer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--rl-u) * 10)">
      <div style="display: grid; gap: calc(var(--rl-u) * 3)">
        <rl-text text="Documents" underline />
        <rl-file-list label="Documents" [files]="_source()" [(selected)]="_picked" />
      </div>
      <div style="display: grid; gap: calc(var(--rl-u) * 3); align-content: start">
        <rl-text text="Desktop" underline />
        <rl-file-list label="Desktop" [files]="_pasted()" />
      </div>
      <div style="display: flex; gap: calc(var(--rl-u) * 3)">
        <button rl-button label="Cut" [disabled]="!_picked()" (click)="_cut()"></button>
        <button rl-button label="Copy" [disabled]="!_picked()" (click)="_copy()"></button>
        <button
          rl-button
          variant="filled"
          label="Paste"
          [disabled]="_empty()"
          (click)="_paste()"
        ></button>
      </div>
      <rl-clipboard-viewer />
    </div>
  `,
})
class ClipboardDemo {
  readonly #clipboard = inject(ReliefClipboard);
  readonly #shortcuts = inject(ReliefShortcuts);
  protected readonly _source = signal(documents);
  protected readonly _pasted = signal<FileEntry[]>([]);
  protected readonly _picked = signal('');
  protected readonly _empty = this.#clipboard.isEmpty;
  readonly #chosen = computed(() => this._source().filter((f) => f.id === this._picked()));
  #copies = 0;

  readonly #setup = (() => {
    this.#clipboard.clear();
    this.#shortcuts.platform.set('mac');
    inject(DestroyRef).onDestroy(
      this.#shortcuts.register(
        { id: 'cut', keys: 'mod+x', label: 'Cut', group: 'Edit', run: () => this._cut() },
        { id: 'copy', keys: 'mod+c', label: 'Copy', group: 'Edit', run: () => this._copy() },
        { id: 'paste', keys: 'mod+v', label: 'Paste', group: 'Edit', run: () => this._paste() },
      ),
    );
    return true;
  })();

  protected _cut(): void {
    this.#clipboard.cut(this.#chosen().map(toItem), 'Documents');
  }

  protected _copy(): void {
    this.#clipboard.copy(this.#chosen().map(toItem), 'Documents');
  }

  protected _paste(): void {
    const contents = this.#clipboard.paste();
    if (!contents) return;
    const files = contents.items.map((item) => item.data as FileEntry);
    const ids = new Set(files.map((f) => f.id));
    if (contents.mode === 'cut') this._source.update((all) => all.filter((f) => !ids.has(f.id)));
    this._pasted.update((all) => [
      ...all,
      ...files.map((f) => ({ ...f, id: `${f.id}-${++this.#copies}` })),
    ]);
  }
}

const meta = preview.meta({
  component: ReliefClipboardViewer,
  decorators: [moduleMetadata({ imports: [ClipboardDemo] })],
  render: () => ({ template: `<sb-clipboard-demo />` }),
});

/** Copy leaves the file in place and on the clipboard; Cut moves it on paste and empties it. */
export const CutCopyPaste = meta.story({
  play: async ({ canvas, userEvent }) => {
    const documentsList = canvas.getByRole('listbox', { name: 'Documents' });
    const desktop = canvas.getByRole('listbox', { name: 'Desktop' });
    await userEvent.click(canvas.getByRole('option', { name: /Report/ }));
    await userEvent.keyboard('{Meta>}c{/Meta}');
    await waitFor(() =>
      expect(canvas.getByText('Report, copied from Documents.')).toBeInTheDocument(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Paste' }));
    await waitFor(() => expect(desktop).toHaveTextContent('Report'));
    await expect(documentsList).toHaveTextContent('Report');

    await userEvent.click(canvas.getByRole('option', { name: /Moonrise/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Cut' }));
    await waitFor(() =>
      expect(canvas.getByText('Moonrise, cut from Documents.')).toBeInTheDocument(),
    );
    await userEvent.keyboard('{Meta>}v{/Meta}');
    await waitFor(() => expect(documentsList).not.toHaveTextContent('Moonrise'));
    await expect(desktop).toHaveTextContent('Moonrise');
    await expect(canvas.getByText('The clipboard is empty.')).toBeInTheDocument();
  },
});

/** Nothing cut or copied yet. */
export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('The clipboard is empty.')).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Paste' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
});
