import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefProgress } from './progress';

const meta = preview.meta({
  title: 'Progress',
  component: ReliefProgress,
  args: { type: 'linear', value: 0.6, length: 140, label: 'Upload' },
});

export const Linear = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Upload' })).toHaveAttribute(
      'aria-valuenow',
      '60',
    );
  },
});
export const LinearIndeterminate = meta.story({ args: { value: null } });
export const Circular = meta.story({ args: { type: 'circular', value: 0.75 } });
export const CircularIndeterminate = meta.story({
  args: { type: 'circular', value: null, label: 'Syncing' },
});
