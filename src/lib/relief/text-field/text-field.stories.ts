import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefTextField } from './text-field';

const meta = preview.meta({
  title: 'Text field',
  component: ReliefTextField,
  args: { label: 'Name', value: '', width: 170, disabled: false, valueChange: fn() },
});

export const Empty = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole('textbox', { name: 'Name' });
    await userEvent.type(input, 'Ada');
    await expect(input).toHaveValue('Ada');
    await expect(args.valueChange).toHaveBeenLastCalledWith('Ada');
  },
});
export const Filled = meta.story({ args: { value: 'Ada Lovelace' } });
export const WithHint = meta.story({
  args: {
    label: 'Email',
    value: 'ada@example.com',
    hint: 'We never share it',
    leadingIcon: 'user',
  },
});
export const ErrorState = meta.story({
  name: 'Error',
  args: { label: 'Email', value: 'ada@', error: 'That is not an email address' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  },
});
export const Password = meta.story({
  args: { label: 'Password', type: 'password', value: 'tiles4ever' },
});
export const Search = meta.story({
  args: { label: 'Search', type: 'search', leadingIcon: 'search', placeholder: 'Find a plane' },
});
export const Disabled = meta.story({
  args: { value: 'Locked', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toBeDisabled();
  },
});
