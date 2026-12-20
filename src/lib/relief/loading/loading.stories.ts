import { moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefLoading } from './loading';

const meta = preview.meta({
  title: 'Loading indicator',
  component: ReliefLoading,
  decorators: [moduleMetadata({ imports: [ReliefLoading] })],
  args: { label: 'Loading planes', contained: false, size: 24 },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Loading planes' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  },
});
export const Contained = meta.story({ args: { contained: true } });
export const Sizes = meta.story({
  render: () => ({
    template: `
      <div style="padding: calc(var(--rl-u) * 12); display: flex; gap: calc(var(--rl-u) * 10); align-items: center; justify-content: center">
        <rl-loading label="Small" [size]="16" />
        <rl-loading label="Medium" [size]="24" />
        <rl-loading label="Large" [size]="40" />
        <rl-loading label="Contained" [size]="40" contained />
      </div>`,
  }),
});
