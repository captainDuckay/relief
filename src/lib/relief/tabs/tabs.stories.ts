import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefTabs } from './tabs';

const meta = preview.meta({
  title: 'Tabs',
  component: ReliefTabs,
  args: {
    label: 'Period',
    tabs: [
      { id: 'today', label: 'Today', icon: 'sun' },
      { id: 'week', label: 'Week' },
      { id: 'year', label: 'Year' },
    ],
    selected: 'today',
    selectedChange: fn(),
  },
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    canvas.getByRole('tab', { name: 'Today' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(args.selectedChange).toHaveBeenCalledWith('week');
  },
});
export const SecondSelected = meta.story({ args: { selected: 'week' } });
export const Hovered = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const tab = canvas.getByRole('tab', { name: 'Year' });
    const line = canvasElement.querySelector('rl-tabs .hover-line')!;
    const isUnder = (target: HTMLElement) => {
      const [lineBox, tabBox] = [line.getBoundingClientRect(), target.getBoundingClientRect()];
      return lineBox.left > tabBox.left && lineBox.right < tabBox.right && lineBox.width > 0;
    };

    await expect(isUnder(canvas.getByRole('tab', { name: 'Today' }))).toBe(true);
    await userEvent.hover(tab);
    await waitFor(() => expect(isUnder(tab)).toBe(true));
  },
});
/** Nothing to slide out from: the line appears under the hovered tab at once. */
export const NoneSelected = meta.story({
  args: { selected: '' },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const line = canvasElement.querySelector('rl-tabs .hover-line')!;
    await expect(line.getBoundingClientRect().width).toBe(0);
    await userEvent.hover(canvas.getByRole('tab', { name: 'Week' }));
    await waitFor(() => expect(line.getBoundingClientRect().width).toBeGreaterThan(0));
  },
});
