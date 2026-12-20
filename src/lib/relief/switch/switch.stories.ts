import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefSwitch } from './switch';

const meta = preview.meta({
  title: 'Switch',
  component: ReliefSwitch,
  args: { label: 'Tilt the hero', checked: false, disabled: false, checkedChange: fn() },
});

export const Off = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const control = canvas.getByRole('switch', { name: 'Tilt the hero' });
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await expect(args.checkedChange).toHaveBeenCalledWith(true);
  },
});
export const On = meta.story({ args: { checked: true } });
export const Disabled = meta.story({
  args: { disabled: true, checked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toBeDisabled();
  },
});
