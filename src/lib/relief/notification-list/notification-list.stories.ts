import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefNotificationList } from './notification-list';

const meta = preview.meta({
  component: ReliefNotificationList,
  args: {
    items: [
      {
        id: 'web',
        title: 'Web is sharing',
        body: 'The others see the whole screen.',
        picture: PROGRAM_PICTURES.browser,
        time: '14:20',
      },
      {
        id: 'trash',
        title: 'Trash emptied',
        body: '3 items gone for good.',
        icon: 'trash',
        time: '13:55',
      },
      { id: 'hello', title: 'Welcome to Relief', icon: 'sparkle', time: '9:02' },
    ],
    removed: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="padding: calc(var(--rl-u) * 12); width: calc(var(--rl-u) * 150)">
        <rl-notification-list [items]="items" [emptyText]="emptyText ?? 'Nothing new.'" (removed)="removed($event)" />
      </div>`,
  }),
});

export const Notifications = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Trash emptied' }));
    await expect(args.removed).toHaveBeenCalledWith('trash');
  },
});

export const Empty = meta.story({
  args: { items: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nothing new.')).toBeInTheDocument();
  },
});
