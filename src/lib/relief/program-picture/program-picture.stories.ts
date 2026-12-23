import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { bigIcon } from '../core/big-icons';
import { ReliefText } from '../text/text';
import { ReliefProgramPicture } from './program-picture';

const meta = preview.meta({
  component: ReliefProgramPicture,
  decorators: [moduleMetadata({ imports: [ReliefProgramPicture, ReliefText] })],
  args: { src: PROGRAM_PICTURES.browser, fallback: bigIcon('app'), size: 32 },
});

/** The picture keeps its own colours on any plane. */
export const Default = meta.story({
  play: async ({ canvasElement }) => {
    const image = canvasElement.querySelector('img')!;
    await waitFor(() => expect(image.naturalWidth).toBeGreaterThan(0));
    await expect(getComputedStyle(image).mixBlendMode).toBe('normal');
    await expect(getComputedStyle(image).filter).toBe('none');
  },
});

/** Without a picture that loads, the fallback is drawn in tiles. */
export const Missing = meta.story({
  args: { src: 'data:image/png;base64,AAAA' },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('rl-tiles')).not.toBeNull());
    await expect(canvasElement.querySelector('img')).toBeNull();
  },
});

export const Small = meta.story({ args: { size: 12 } });
