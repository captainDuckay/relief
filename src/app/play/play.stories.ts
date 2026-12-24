import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Play } from './play';

/** What else a tile could be: eight toys, each on a plane of its own. */
const meta = preview.meta({
  component: Play,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
});

export const Playground = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Playground');
    await expect(canvas.getAllByRole('heading', { level: 2 })).toHaveLength(8);
  },
});
