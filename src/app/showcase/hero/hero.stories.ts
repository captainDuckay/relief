import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { CURSOR_HOTSPOTS } from '../../../lib/relief';
import { Hero } from './hero';

/**
 * The reel on its own: four scenes on a tilted plane, driven by a tiled
 * pointer, with a camera that follows the hand.
 */
const meta = preview.meta({
  title: 'Hero reel',
  component: Hero,
  parameters: { reliefBare: true },
  tags: ['!autodocs'],
  args: { pitch: 6, tilt: true },
  render: (args) => ({
    props: args,
    template: `<div style="height: 72vh; min-height: 420px"><app-hero [pitch]="pitch" [tilt]="tilt" /></div>`,
  }),
});

export const Reel = meta.story();
export const Flat = meta.story({ args: { tilt: false } });

export const PointerLandsOnTarget = meta.story({
  args: { tilt: false },
  play: async ({ args, canvasElement }) => {
    const pointer = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('.pointer');
      if (!el) throw new Error('No pointer yet');
      return el;
    });
    const begin = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('.begin');
      if (!el) throw new Error('No Begin button yet');
      return el;
    });
    const [hotspotX, hotspotY] = CURSOR_HOTSPOTS.arrow;
    let pressedAt: { x: number; y: number } | undefined;
    begin.addEventListener('pointerdown', () => {
      const at = pointer.getBoundingClientRect();
      const tile = args.pitch * (at.width / pointer.offsetWidth);
      pressedAt = { x: at.left + hotspotX * tile, y: at.top + hotspotY * tile };
    });
    const press = await waitFor(
      () => {
        if (!pressedAt) throw new Error('Begin not pressed yet');
        return pressedAt;
      },
      { timeout: 15000 },
    );
    const target = begin.getBoundingClientRect();
    await expect(press.x).toBeGreaterThanOrEqual(target.left);
    await expect(press.x).toBeLessThanOrEqual(target.right);
    await expect(press.y).toBeGreaterThanOrEqual(target.top);
    await expect(press.y).toBeLessThanOrEqual(target.bottom);
  },
});
