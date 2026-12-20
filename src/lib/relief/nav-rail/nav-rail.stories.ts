import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefNavRail } from './nav-rail';

const meta = preview.meta({
  title: 'Navigation rail',
  component: ReliefNavRail,
  args: {
    label: 'Mail',
    destinations: [
      { id: 'inbox', label: 'Inbox', icon: 'folder', badge: 3 },
      { id: 'starred', label: 'Starred', icon: 'star' },
      { id: 'alerts', label: 'Alerts', icon: 'bell', badge: 0 },
      { id: 'trash', label: 'Trash', icon: 'trash' },
    ],
    selected: 'inbox',
    selectedChange: fn(),
  },
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Starred' }));
    await expect(args.selectedChange).toHaveBeenCalledWith('starred');
  },
});
export const AlertsSelected = meta.story({ args: { selected: 'alerts' } });
export const Bar = meta.story({
  args: { layout: 'bar' },
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole('button', { name: /Inbox/ }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Starred' })).toHaveFocus();
    await expect(args.selectedChange).not.toHaveBeenCalled();
  },
});
