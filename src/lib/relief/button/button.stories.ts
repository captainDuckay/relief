import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from './button';

const meta = preview.meta({
  title: 'Button',
  component: ReliefButton,
  decorators: [moduleMetadata({ imports: [ReliefButton] })],
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['filled', 'tonal', 'outlined', 'elevated', 'text'],
    },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    icon: {
      control: 'select',
      options: [null, 'check', 'plus', 'play', 'heart', 'star', 'search', 'trash'],
    },
  },
  args: { label: 'Continue', variant: 'outlined', size: 'md', icon: null, disabled: false },
  render: (args) => ({
    props: { ...args, onClick: fn() },
    template: `<button rl-button [label]="label" [variant]="variant" [size]="size" [icon]="icon" [disabled]="disabled" (click)="onClick()"></button>`,
  }),
});

export const Outlined = meta.story({
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Continue' });
    await userEvent.click(button);
    await expect(button).toBeEnabled();
  },
});

export const Filled = meta.story({ args: { variant: 'filled', label: 'Save', icon: 'check' } });

export const Tonal = meta.story({
  args: { variant: 'tonal', label: 'Add to plane', icon: 'plus' },
});

export const Elevated = meta.story({ args: { variant: 'elevated', label: 'Elevated' } });

export const Text = meta.story({ args: { variant: 'text', label: 'Learn more' } });

export const WithIcon = meta.story({ args: { variant: 'outlined', label: 'Play', icon: 'play' } });

export const Disabled = meta.story({
  args: { variant: 'filled', label: 'Unavailable', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
  },
});

/** The outline is dithered; the label keeps every tile, in quiet ink. */
export const DisabledOutlined = meta.story({
  args: { variant: 'outlined', label: 'Select All', icon: 'check', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Select All' })).toBeDisabled();
  },
});

/** Every variant at every size, side by side. */
export const Matrix = meta.story({
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(5, max-content); gap: calc(var(--rl-u) * 6); align-items: center">
        @for (size of ['sm', 'md', 'lg']; track size) {
          @for (variant of ['filled', 'tonal', 'outlined', 'elevated', 'text']; track variant) {
            <button rl-button [variant]="variant" [size]="size" [label]="variant"></button>
          }
        }
      </div>
    `,
  }),
});
