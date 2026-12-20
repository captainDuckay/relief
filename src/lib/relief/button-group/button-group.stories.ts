import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButtonGroup } from './button-group';

const meta = preview.meta({
  title: 'Button group',
  component: ReliefButtonGroup,
  args: {
    label: 'View',
    options: [
      { value: 'day', label: 'Day' },
      { value: 'week', label: 'Week' },
      { value: 'month', label: 'Month' },
      { value: 'year', label: 'Year' },
    ],
    value: 'week',
    valueChange: fn(),
  },
});

export const Connected = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Month' }));
    await expect(args.valueChange).toHaveBeenCalledWith('month');
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Month' })).toHaveAttribute('aria-pressed', 'true'),
    );
  },
});

export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Day' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Week' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: 'Year' })).toHaveFocus();
  },
});

export const WithIcons = meta.story({
  args: {
    label: 'Tone',
    options: [
      { value: 'pale', label: 'Pale', icon: 'sun' },
      { value: 'night', label: 'Night', icon: 'moon' },
    ],
    value: 'pale',
  },
});
