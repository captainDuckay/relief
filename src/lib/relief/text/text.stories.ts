import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefText } from './text';

const meta = preview.meta({
  title: 'Text',
  component: ReliefText,
  args: {
    text: 'Every pixel is a place.',
    maxWidth: 0,
    align: 'start',
    inverse: false,
    underline: false,
    secondary: false,
    reveal: 'none',
  },
  argTypes: {
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    reveal: {
      control: 'select',
      options: ['none', 'right', 'left', 'down', 'up', 'diagonal', 'scatter'],
    },
  },
});

export const SingleLine = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Every pixel is a place.')).toBeInTheDocument();
  },
});
export const Wrapped = meta.story({
  args: {
    text: 'Relief is a design language of one bit. Every shape is made of tiles, and every tile is a darker shade of the plane it sits on.',
    maxWidth: 200,
  },
});
export const Centered = meta.story({
  args: { text: 'One hue per plane.\nOne pitch per plane.\nOne bit per pixel.', align: 'center' },
});
export const Inverse = meta.story({ args: { text: '24 Point', inverse: true } });
export const Underlined = meta.story({ args: { text: 'Learn more', underline: true } });
export const Secondary = meta.story({
  args: { text: 'Dec 24 to Dec 28', secondary: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Dec 24 to Dec 28')).toBeInTheDocument();
  },
});
export const Arriving = meta.story({
  args: { text: 'Tiles arrive, they never fade.', reveal: 'right' },
});
export const Typing = meta.story({
  args: { text: 'Every pixel is a place.', visibleChars: 13, caret: true },
});
