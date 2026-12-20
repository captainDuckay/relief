import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefIconButton } from './icon-button';

// A story-only handler: these components have no outputs of their own.
const onClick = fn();

const meta = preview.meta({
  beforeEach: () => {
    onClick.mockClear();
  },
  title: 'Icon button',
  component: ReliefIconButton,
  decorators: [moduleMetadata({ imports: [ReliefIconButton] })],
  argTypes: {
    variant: { control: 'inline-radio', options: ['standard', 'filled', 'tonal', 'outlined'] },
    icon: {
      control: 'select',
      options: [
        'heart',
        'star',
        'play',
        'pause',
        'trash',
        'search',
        'menu',
        'close',
        'plus',
        'bell',
      ],
    },
  },
  args: { icon: 'heart', label: 'Like', variant: 'standard', disabled: false },
  render: (args) => ({
    props: { ...args, onClick },
    template: `<button rl-icon-button [icon]="icon" [label]="label" [variant]="variant" [selected]="selected" [disabled]="disabled" (click)="onClick()"></button>`,
  }),
});

export const Standard = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Like' }));
    await expect(onClick).toHaveBeenCalled();
  },
});
export const Filled = meta.story({ args: { variant: 'filled', icon: 'play', label: 'Play' } });
export const Tonal = meta.story({ args: { variant: 'tonal', icon: 'star', label: 'Star' } });
export const Outlined = meta.story({
  args: { variant: 'outlined', icon: 'trash', label: 'Delete' },
});
export const ToggleOn = meta.story({
  args: { selected: true, icon: 'heart', label: 'Liked' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Liked' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  },
});
export const ToggleOff = meta.story({
  args: { selected: false, variant: 'filled', icon: 'bell', label: 'Notifications' },
});
export const Disabled = meta.story({
  args: { disabled: true, variant: 'filled', icon: 'search', label: 'Search' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Search' })).toBeDisabled();
  },
});
