import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefCheckbox } from './checkbox';

const meta = preview.meta({
  title: 'Checkbox',
  component: ReliefCheckbox,
  args: {
    label: 'Send me the newsletter',
    checked: false,
    indeterminate: false,
    disabled: false,
    checkedChange: fn(),
  },
});

export const Unchecked = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const box = canvas.getByRole('checkbox', { name: 'Send me the newsletter' });
    await userEvent.click(box);
    await expect(box).toBeChecked();
    await expect(args.checkedChange).toHaveBeenCalledWith(true);
  },
});
export const Checked = meta.story({ args: { checked: true } });
export const Indeterminate = meta.story({ args: { indeterminate: true, label: 'Select all' } });
export const Disabled = meta.story({
  args: { disabled: true, checked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toBeDisabled();
  },
});
