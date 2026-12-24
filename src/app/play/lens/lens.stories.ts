import { expect, spyOn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Lens } from './lens';

const meta = preview.meta({ component: Lens, parameters: { reliefBare: true } });

export const Planet = meta.story();

export const Donut = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Donut' }));
  },
});

function testCard(): MediaStream {
  const card = document.createElement('canvas');
  card.width = 320;
  card.height = 240;
  const context = card.getContext('2d')!;
  const draw = () => {
    const light = context.createRadialGradient(160, 120, 10, 160, 120, 150);
    light.addColorStop(0, '#fff');
    light.addColorStop(1, '#000');
    context.fillStyle = light;
    context.fillRect(0, 0, card.width, card.height);
    if (card.width) requestAnimationFrame(draw);
  };
  draw();
  return card.captureStream();
}

/** A drawn test card stands in for the camera. */
export const You = meta.story({
  beforeEach: () => {
    spyOn(navigator.mediaDevices, 'getUserMedia').mockImplementation(() =>
      Promise.resolve(testCard()),
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'You' }));
    await expect(
      await canvas.findByText('Only you see this. Nothing is kept or sent.'),
    ).toBeInTheDocument();
  },
});

export const CameraRefused = meta.story({
  beforeEach: () => {
    spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValue(
      new DOMException('Permission denied', 'NotAllowedError'),
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'You' }));
    await expect(await canvas.findByText('No camera, or it was not allowed')).toBeInTheDocument();
  },
});
