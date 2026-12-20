import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefRadioGroup } from './radio-group';

const options = [
  { value: 'deep', label: 'Deep' },
  { value: 'pale', label: 'Pale' },
  { value: 'night', label: 'Night' },
];

const meta = preview.meta({
  title: 'Radio group',
  component: ReliefRadioGroup,
  args: {
    label: 'Tone',
    options,
    value: 'deep',
    orientation: 'vertical',
    disabled: false,
    valueChange: fn(),
  },
});

export const Vertical = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const night = canvas.getByRole('radio', { name: 'Night' });
    await userEvent.click(night);
    await expect(night).toBeChecked();
    await expect(args.valueChange).toHaveBeenCalledWith('night');
  },
});
export const Horizontal = meta.story({ args: { orientation: 'horizontal' } });
export const WithDisabledOption = meta.story({
  args: { options: [...options.slice(0, 2), { value: 'night', label: 'Night', disabled: true }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Night' })).toBeDisabled();
  },
});
export const Disabled = meta.story({ args: { disabled: true } });
