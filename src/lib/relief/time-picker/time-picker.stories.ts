import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { ReliefTimePicker } from './time-picker';

const face = { width: 120, height: 150 };
const centre = { x: 60, y: 94 };
const rings = { outer: 44, inner: 29 };

function hourOnDial(hour: number, radius: number) {
  const angle = ((hour % 12) / 12) * Math.PI * 2;
  return {
    x: centre.x + radius * Math.sin(angle),
    y: centre.y - radius * Math.cos(angle),
  };
}

const meta = preview.meta({
  title: 'Time picker',
  component: ReliefTimePicker,
  args: { value: '09:41', label: 'Alarm', valueChange: fn() },
});

export const Hours = meta.story({});
export const Afternoon = meta.story({ args: { value: '17:25' } });
export const PointerOnDial = meta.story({
  play: async ({ canvasElement, userEvent, args }) => {
    for (const [hour, radius] of [
      [3, rings.outer],
      [7, rings.outer],
      [15, rings.inner],
      [22, rings.inner],
    ]) {
      const tiles = canvasElement.querySelector('rl-time-picker .face rl-tiles')!;
      const coords = pointOnTiles(tiles, face, hourOnDial(hour, radius));
      const target = hitAt(coords);
      await expect(target).toHaveAccessibleName('Hour');
      await userEvent.pointer([
        { keys: '[MouseLeft>]', target, coords },
        { keys: '[/MouseLeft]', target, coords },
      ]);
      await expect(args.valueChange).toHaveBeenLastCalledWith(`${`${hour}`.padStart(2, '0')}:41`);
      await waitFor(() => expect(hitAt(coords)).toHaveAccessibleName('Minute'));
      await userEvent.click(canvasElement.querySelector('[aria-label^="Hours"]')!);
    }
  },
});
export const PointerOnDialFractionalPitch = meta.story({
  ...PointerOnDial.input,
  parameters: { reliefPitch: 3.25 },
});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const dial = canvas.getByRole('slider', { name: 'Hour' });
    dial.focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect(args.valueChange).toHaveBeenLastCalledWith('11:41');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('slider', { name: 'Minute' })).toBeInTheDocument());
    await userEvent.keyboard('{PageUp}');
    await expect(args.valueChange).toHaveBeenLastCalledWith('11:46');
  },
});
export const Minutes = meta.story({
  args: { value: '07:32' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Minutes/ }));
    await expect(canvas.getByRole('button', { name: /Minutes/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  },
});
export const Typed = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Type the time' }));
    const hours = canvas.getByRole('textbox', { name: /Hours/ });
    await userEvent.clear(hours);
    await userEvent.type(hours, '18');
    await expect(args.valueChange).toHaveBeenLastCalledWith('18:41');
    const minutes = canvas.getByRole('textbox', { name: /Minutes/ });
    await waitFor(() => expect(minutes).toHaveFocus());
    await userEvent.clear(minutes);
    await userEvent.type(minutes, '5');
    await expect(args.valueChange).toHaveBeenLastCalledWith('18:05');
  },
});
