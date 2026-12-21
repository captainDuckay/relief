import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { FileEntry } from '../file-list/models';
import { TreeNode } from '../tree/models';
import { ReliefFileDialog } from './file-dialog';

const onOpened = fn();
const onSaved = fn();
const onCancelled = fn();

const folders: TreeNode[] = [
  {
    id: 'hd',
    label: 'Relief HD',
    icon: 'home',
    children: [
      {
        id: 'documents',
        label: 'Documents',
        icon: 'folder',
        children: [{ id: 'letters', label: 'Letters', icon: 'folder' }],
      },
      { id: 'pictures', label: 'Pictures', icon: 'folder' },
      { id: 'music', label: 'Music', icon: 'folder' },
    ],
  },
];

const files: Record<string, FileEntry[]> = {
  hd: [
    { id: 'documents', name: 'Documents', icon: 'folder', kind: 'Folder' },
    { id: 'pictures', name: 'Pictures', icon: 'folder', kind: 'Folder' },
    { id: 'music', name: 'Music', icon: 'folder', kind: 'Folder' },
  ],
  documents: [
    { id: 'letters', name: 'Letters', icon: 'folder', kind: 'Folder' },
    { id: 'report', name: 'Report', icon: 'document', kind: 'Text document', size: 12 },
    { id: 'budget', name: 'Budget', icon: 'document', kind: 'Spreadsheet', size: 30 },
    { id: 'notes', name: 'Notes', icon: 'pen', kind: 'Text document', size: 4 },
  ],
  letters: [{ id: 'dear-ada', name: 'Dear Ada', icon: 'document', kind: 'Letter', size: 3 }],
  pictures: [{ id: 'moonrise', name: 'Moonrise', icon: 'sun', kind: 'Picture', size: 96 }],
  music: [],
};

const meta = preview.meta({
  beforeEach: () => {
    onOpened.mockClear();
    onSaved.mockClear();
    onCancelled.mockClear();
  },
  component: ReliefFileDialog,
  decorators: [moduleMetadata({ imports: [ReliefFileDialog, ReliefButton] })],
  parameters: { reliefBare: true },
  args: { mode: 'open' },
  render: (args) => ({
    props: { ...args, folders, files, onOpened, onSaved, onCancelled, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" [label]="mode === 'save' ? 'Save…' : 'Open…'" (click)="open = true"></button>
      </div>
      <rl-file-dialog
        [mode]="mode"
        [folders]="folders"
        [files]="files"
        folder="documents"
        [name]="mode === 'save' ? 'Untitled' : ''"
        [(open)]="open"
        (opened)="onOpened($event.path)"
        (saved)="onSaved($event.path)"
        (cancelled)="onCancelled()"
      />`,
  }),
});

/** Pick a file and press Open; a folder in the list steps into it. */
export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open…' }));
    await canvas.findByRole('dialog', { name: 'Open' });
    const first = await canvas.findByRole('option', { name: /Budget/ });
    await waitFor(() => expect(first).toHaveFocus());
    const openButton = await canvas.findByRole('button', { name: 'Open' });
    await userEvent.dblClick(await canvas.findByRole('option', { name: /Letters/ }));
    await canvas.findByRole('listbox', { name: 'Files in Letters' });
    await expect(openButton).toBeDisabled();
    await userEvent.click(await canvas.findByRole('option', { name: /Dear Ada/ }));
    await expect(openButton).toBeEnabled();
    await userEvent.click(openButton);
    await expect(onOpened).toHaveBeenCalledWith('Relief HD / Documents / Letters / Dear Ada');
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
});

/** Type a name and press Enter to save it in the folder shown. */
export const Save = meta.story({
  args: { mode: 'save' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save…' }));
    await canvas.findByRole('dialog', { name: 'Save As' });
    const field = await canvas.findByLabelText('Save as');
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.clear(field);
    await userEvent.type(field, 'Minutes{Enter}');
    await expect(onSaved).toHaveBeenCalledWith('Relief HD / Documents / Minutes');
  },
});

/** Escape closes the dialog and reports that nothing was chosen. */
export const Cancel = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open…' }));
    await canvas.findByRole('dialog', { name: 'Open' });
    const first = await canvas.findByRole('option', { name: /Budget/ });
    await waitFor(() => expect(first).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onCancelled).toHaveBeenCalled());
    await expect(onOpened).not.toHaveBeenCalled();
  },
});
