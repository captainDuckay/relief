import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefSegmented } from './segmented';

const meta = preview.meta({
  title: 'Segmented button',
  component: ReliefSegmented,
  args: {
    label: 'Show',
    options: [
      { value: 'day', label: 'Day', icon: 'sun' },
      { value: 'week', label: 'Week' },
      { value: 'month', label: 'Month' },
    ],
    value: 'day',
    valueChange: fn(),
  },
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const week = canvas.getByRole('radio', { name: 'Week' });
    await userEvent.click(week);
    await expect(week).toHaveAttribute('aria-checked', 'true');
    await expect(args.valueChange).toHaveBeenCalledWith('week');
  },
});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole('radio', { name: 'Day' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(args.valueChange).toHaveBeenCalledWith('week');
  },
});
export const TwoOptions = meta.story({
  args: {
    options: [
      { value: 'list', label: 'List', icon: 'menu' },
      { value: 'grid', label: 'Grid', icon: 'sliders' },
    ],
    value: 'grid',
  },
});
