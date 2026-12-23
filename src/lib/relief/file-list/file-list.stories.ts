import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefFileList } from './file-list';

const meta = preview.meta({
  title: 'File list',
  component: ReliefFileList,
  args: {
    label: 'Documents',
    files: [
      { id: 'a', name: 'Pale planes.txt', icon: 'document', kind: 'Text', size: 4 },
      { id: 'b', name: 'Dunes.pict', icon: 'eye', kind: 'Picture', size: 86 },
      { id: 'c', name: 'Letters', icon: 'folder', kind: 'Folder' },
      { id: 'd', name: 'Chime.snd', icon: 'bell', kind: 'Sound', size: 140 },
    ],
    selected: 'a',
    multiple: false,
    selection: [],
    opened: fn(),
  },
  render: (args) => ({
    props: args,
    template: `<div style="padding: calc(var(--rl-u) * 8); width: calc(var(--rl-u) * 220)"><rl-file-list [label]="label" [files]="files" [(selected)]="selected" [multiple]="multiple" [selection]="selection" (opened)="opened($event.id)" /></div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const options = () => canvas.getAllByRole('option');
    await expect(options()[0]).toHaveTextContent('Chime.snd');
    await userEvent.click(canvas.getByRole('button', { name: /Sort by Size/ }));
    await waitFor(() => expect(options()[0]).toHaveTextContent('Letters'));
    options()[1].focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.opened).toHaveBeenCalled();
  },
});

/** Names and kinds that do not fit their column end in an ellipsis; the rows still say them in full. */
export const LongNames = meta.story({
  args: {
    files: [
      { id: 'a', name: 'Budget', icon: 'document', kind: 'Text', size: 4 },
      {
        id: 'b',
        name: 'Minutes of the meeting in May',
        icon: 'document',
        kind: 'Spreadsheet template',
        size: 86,
      },
      { id: 'c', name: 'Photographs from the coast', icon: 'folder', kind: 'Folder' },
    ],
    selected: 'c',
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('option', {
        name: 'Minutes of the meeting in May, Spreadsheet template, 86 K',
      }),
    ).toBeVisible();
  },
});

/** Shift takes all up to a row, Ctrl or Cmd one more. */
export const Several = meta.story({
  args: { multiple: true, selected: '' },
  play: async ({ canvas, userEvent }) => {
    const chosen = () =>
      canvas
        .queryAllByRole('option', { selected: true })
        .map((row) => row.textContent?.trim().split(',')[0]);
    await userEvent.click(canvas.getByRole('option', { name: /Chime/ }));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(canvas.getByRole('option', { name: /Letters/ }));
    await userEvent.keyboard('{/Shift}{Control>}');
    await userEvent.click(canvas.getByRole('option', { name: /Dunes/ }));
    await expect(chosen()).toEqual(['Chime.snd', 'Letters']);
    await userEvent.click(canvas.getByRole('option', { name: /Pale planes/ }));
    await userEvent.keyboard('{/Control}');
    await expect(chosen()).toEqual(['Chime.snd', 'Letters', 'Pale planes.txt']);
    await userEvent.keyboard('{ArrowUp}');
    await expect(chosen()).toEqual(['Letters']);
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await expect(chosen()).toEqual(['Dunes.pict', 'Letters']);
    await userEvent.keyboard('{Control>}a{/Control}');
    await expect(chosen()).toHaveLength(4);
  },
});
