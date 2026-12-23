import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt } from '../../../stories/pointer';
import {
  SMALL_SCREEN,
  expectOnScreen,
  expectReachable,
  resizeScreen,
} from '../../../stories/small-screen';
import { ReliefButton } from '../button/button';
import { FileEntry } from '../file-list/models';
import { TreeNode } from '../tree/models';
import { ReliefFileDialog } from './file-dialog';

const onOpened = fn();
const onSaved = fn();
const onCancelled = fn();
const onFolder = fn();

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
    onFolder.mockClear();
  },
  component: ReliefFileDialog,
  decorators: [moduleMetadata({ imports: [ReliefFileDialog, ReliefButton] })],
  parameters: { reliefBare: true },
  args: { mode: 'open', several: false, filters: [] },
  render: (args) => ({
    props: { ...args, folders, files, onOpened, onSaved, onCancelled, onFolder, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" [label]="mode === 'save' ? 'Save…' : mode === 'folder' ? 'Choose…' : 'Open…'" (click)="open = true"></button>
      </div>
      <rl-file-dialog
        [mode]="mode"
        [several]="several"
        [filters]="filters"
        [folders]="folders"
        [files]="files"
        folder="documents"
        [name]="mode === 'save' ? 'Untitled' : ''"
        [(open)]="open"
        (opened)="onOpened($event.path, $event.all.length)"
        (folderChosen)="onFolder($event.path)"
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
    await expect(onOpened).toHaveBeenCalledWith('Relief HD / Documents / Letters / Dear Ada', 1);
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

/** In a small window the panes give up height first; the title, the name and the buttons stay. */
export const SmallScreen = meta.story({
  ...SMALL_SCREEN,
  args: { mode: 'save' },
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Save…' }));
    const field = await canvas.findByLabelText('Save as');
    await waitFor(() => expect(field).toHaveFocus());
    const title = canvas.getByRole('heading', { name: 'Save As' });
    const cancel = canvas.getByRole('button', { name: 'Cancel' });
    const save = canvas.getByRole('button', { name: 'Save' });

    await step('Everything but the files is on the screen', async () => {
      await expectOnScreen(title, field, cancel, save);
    });

    await step('The scroll bar of the files is under the pointer', async () => {
      const bar = canvasElement.querySelector('.files > .bar')!;
      const { left, top, width, height } = bar.getBoundingClientRect();
      const hit = hitAt({ clientX: left + width / 2, clientY: top + height / 2 });
      await expect(bar.contains(hit)).toBe(true);
    });

    await step('Tab goes from the files to the name and the buttons', async () => {
      const file = canvas.getByRole('option', { name: /Budget/ });
      file.focus();
      await expectOnScreen(title, file, save);
      await userEvent.tab();
      await expect(field).toHaveFocus();
      await userEvent.tab();
      await expect(cancel).toHaveFocus();
      await userEvent.tab();
      await expect(save).toHaveFocus();
    });

    await step('On a narrower screen the panes stack', async () => {
      if (!resizeScreen(600, 640)) return;
      await expectOnScreen(title, cancel, save);
      await expectReachable(canvas.getByRole('treeitem', { name: /Documents/ }));
      await expectReachable(canvas.getByRole('option', { name: /Report/ }));
      await expectReachable(field);
      await expectOnScreen(title, cancel, save);
    });

    await step('Enter in the name field still saves', async () => {
      await userEvent.clear(field);
      await userEvent.type(field, 'Minutes{Enter}');
      await expect(onSaved).toHaveBeenCalledWith('Relief HD / Documents / Minutes');
    });
  },
});

/** Several files at once, of the kind the program can use. */
export const SeveralOfAKind = meta.story({
  args: {
    several: true,
    filters: [
      { id: 'short', label: 'Short names', patterns: ['no*', 're????'] },
      { id: 'all', label: 'All files', patterns: ['*'] },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open…' }));
    const notes = await canvas.findByRole('option', { name: /Notes/ });
    await expect(canvas.queryByRole('option', { name: /Budget/ })).toBeNull();
    await expect(canvas.getByRole('option', { name: /Letters/ })).toBeInTheDocument();
    await userEvent.click(await canvas.findByRole('button', { name: 'Short names' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'All files' }));
    await userEvent.click(await canvas.findByRole('option', { name: /Budget/ }));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(notes);
    await userEvent.keyboard('{/Shift}');
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    await expect(onOpened).toHaveBeenCalledWith('Relief HD / Documents / Budget', 2);
  },
});

/** The folder that is marked, or the one that is shown when none is. */
export const Folder = meta.story({
  args: { mode: 'folder' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Choose…' }));
    await canvas.findByRole('dialog', { name: 'Choose a Folder' });
    const letters = await canvas.findByRole('option', { name: /Letters/ });
    await expect(canvas.queryByRole('option', { name: /Budget/ })).toBeNull();
    await waitFor(() => expect(letters).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Choose' }));
    await expect(onFolder).toHaveBeenCalledWith('Relief HD / Documents / Letters');
  },
});
