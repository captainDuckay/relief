import { moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefTooltip } from './tooltip';

const meta = preview.meta({
  title: 'Tooltip',
  component: ReliefTooltip,
  decorators: [moduleMetadata({ imports: [ReliefTooltip, ReliefIconButton] })],
  args: { text: 'Keep it', align: 'center' },
  render: (args) => ({
    props: args,
    template: `
      <div style="padding-top: calc(var(--rl-u) * 20)">
        <rl-tooltip [text]="text" [align]="align"><button rl-icon-button icon="star" label="Star"></button></rl-tooltip>
      </div>
    `,
  }),
});

export const OnHover = meta.story({
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Star' });
    await userEvent.hover(button);
    await expect(button).toHaveAttribute('aria-describedby');
  },
});
export const AlignedEnd = meta.story({ args: { align: 'end', text: 'Search mail' } });
