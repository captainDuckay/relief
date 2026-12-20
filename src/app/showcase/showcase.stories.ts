import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Showcase } from './showcase';

/**
 * The brand in one page. Every control in the control panel changes the
 * brand itself: pitch, tone, contrast, hue and the camera.
 */
const meta = preview.meta({
  title: 'Showcase',
  component: Showcase,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
});

export const ControlPanel = meta.story({
  name: 'Showcase',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Control panel' })).toBeInTheDocument();
  },
});

export const LargePitch = meta.story({ args: { initialPitch: 4 } });
