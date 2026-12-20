import { expect, fn } from 'storybook/test';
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
