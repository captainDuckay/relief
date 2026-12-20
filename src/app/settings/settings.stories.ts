import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Settings } from './settings';

/**
 * Relief as everyday interface: a settings app on a Pale plane, where text
 * is meant to be read.
 */
const meta = preview.meta({
  title: 'Settings',
  component: Settings,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
});

export const Display = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: 'Display' })).toBeInTheDocument();
    await userEvent.click(canvas.getAllByRole('button', { name: 'Calendar, 2 new' })[0]);
    await expect(canvas.getByRole('heading', { name: 'Calendar' })).toBeInTheDocument();
  },
});
