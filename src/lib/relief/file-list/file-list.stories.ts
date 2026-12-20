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
    opened: fn(),
  },
  render: (args) => ({
    props: args,
    template: `<div style="padding: calc(var(--rl-u) * 8); width: calc(var(--rl-u) * 220)"><rl-file-list [label]="label" [files]="files" [(selected)]="selected" (opened)="opened($event.id)" /></div>`,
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
