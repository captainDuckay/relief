import { expect, fireEvent, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { ReliefSlider } from './slider';

const trackLength = 100;
const handle = { width: 4, start: 3, middle: 27 };
const drawn = { width: trackLength + handle.width + 6, height: 38 };

const meta = preview.meta({
  title: 'Slider',
  component: ReliefSlider,
  args: {
    label: 'Volume',
    value: 40,
    min: 0,
    max: 100,
    step: 1,
    length: 140,
    unit: '%',
    disabled: false,
    valueChange: fn(),
  },
});

export const Continuous = meta.story({
  play: async ({ canvas, args }) => {
    // user-event does not step range inputs, so move the native slider directly.
    const slider = canvas.getByRole('slider', { name: 'Volume' });
    await fireEvent.input(slider, { target: { value: '41' } });
    await expect(args.valueChange).toHaveBeenCalledWith(41);
  },
});
export const PointerOnHandle = meta.story({
  args: { length: trackLength },
  play: async ({ canvas, canvasElement }) => {
    const slider = canvas.getByRole('slider', { name: 'Volume' });
    const tiles = canvasElement.querySelector('rl-slider rl-tiles')!;
    for (const ratio of [0, 0.25, 1]) {
      const left = handle.start + Math.round(ratio * trackLength);
      for (const x of [left + 0.5, left + handle.width / 2, left + handle.width - 0.5]) {
        await expect(hitAt(pointOnTiles(tiles, drawn, { x, y: handle.middle }))).toBe(slider);
      }
    }
    const box = slider.getBoundingClientRect();
    const travelStart = pointOnTiles(tiles, drawn, {
      x: handle.start,
      y: 0,
    }).clientX;
    const travelEnd = pointOnTiles(tiles, drawn, {
      x: handle.start + trackLength + handle.width,
      y: 0,
    }).clientX;
    await expect(box.left).toBeCloseTo(travelStart, 1);
    await expect(box.right).toBeCloseTo(travelEnd, 1);
  },
});
export const Stepped = meta.story({
  args: { label: 'Pitch', value: 3, min: 2, max: 8, step: 1, unit: ' px' },
});
export const Empty = meta.story({ args: { value: 0 } });
export const Full = meta.story({ args: { value: 100 } });
export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('slider')).toBeDisabled();
  },
});
