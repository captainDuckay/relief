import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { ReliefCard } from './card';

const meta = preview.meta({
  title: 'Card',
  component: ReliefCard,
  decorators: [moduleMetadata({ imports: [ReliefCard, ReliefText] })],
  args: { title: 'Display', variant: 'window', closable: true },
  render: (args) => ({
    props: args,
    template: `
      <rl-card [title]="title" [variant]="variant" [closable]="closable" style="width: calc(var(--rl-u) * 200)">
        <rl-text text="A card is a frame of tiles around ordinary content. It fills the width it is given." [maxWidth]="170" />
      </rl-card>
    `,
  }),
});

export const Window = meta.story();
export const Outlined = meta.story({ args: { variant: 'outlined', title: '' } });
export const Filled = meta.story({ args: { variant: 'filled', title: '' } });
export const Elevated = meta.story({ args: { variant: 'elevated', title: '' } });
export const Modal = meta.story({ args: { variant: 'modal', title: '' } });

/** Opaque over a pale plane: the paper stops at the round corners of the frame. */
export const PaperFollowsOutline = meta.story({
  args: { variant: 'elevated', title: '' },
  decorators: [moduleMetadata({ imports: [ReliefSurface] })],
  render: (args) => ({
    props: args,
    template: `
      <rl-card opaque [variant]="variant" style="width: calc(var(--rl-u) * 120); margin-bottom: calc(var(--rl-u) * -20)">
        <rl-text text="A card over another plane." />
      </rl-card>
      <rl-surface tone="pale" style="width: calc(var(--rl-u) * 140); height: calc(var(--rl-u) * 60)" />`,
  }),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector('rl-card')!;
    await waitFor(() => {
      expect(card.querySelector('.rl-paper')).not.toBeNull();
      expect(paperMismatches(card)).toEqual([]);
    });
    await expect(getComputedStyle(card).backgroundImage).toBe('none');
  },
});
