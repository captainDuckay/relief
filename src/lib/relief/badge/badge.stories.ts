import { moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefBadge } from './badge';

const meta = preview.meta({
  title: 'Badge',
  component: ReliefBadge,
  decorators: [moduleMetadata({ imports: [ReliefBadge, ReliefIconButton] })],
  args: { count: 3, label: '3 unread' },
  render: (args) => ({
    props: args,
    template: `<rl-badge [count]="count" [label]="label"><button rl-icon-button icon="bell" label="Alerts"></button></rl-badge>`,
  }),
});

export const Count = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('3 unread')).toBeInTheDocument();
  },
});
export const Dot = meta.story({ args: { count: null, label: 'New' } });
export const Overflow = meta.story({ args: { count: 240, label: '99+ unread' } });
export const Hidden = meta.story({ args: { count: 0, label: '' } });
