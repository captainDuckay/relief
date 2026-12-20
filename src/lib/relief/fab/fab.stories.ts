import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefFab } from './fab';

// A story-only handler: these components have no outputs of their own.
const onClick = fn();

const meta = preview.meta({
  beforeEach: () => {
    onClick.mockClear();
  },
  title: 'FAB',
  component: ReliefFab,
  decorators: [moduleMetadata({ imports: [ReliefFab] })],
  args: { icon: 'plus', label: 'Compose', text: '', size: 'md' },
  render: (args) => ({
    props: { ...args, onClick },
    template: `<button rl-fab [icon]="icon" [label]="label" [text]="text" [size]="size" (click)="onClick()"></button>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Compose' }));
    await expect(onClick).toHaveBeenCalled();
  },
});
export const Large = meta.story({ args: { size: 'lg', icon: 'sparkle', label: 'Create' } });
export const Extended = meta.story({ args: { icon: 'document', label: '', text: 'New plane' } });
