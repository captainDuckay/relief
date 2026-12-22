import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { ReliefIconButton } from '../icon-button/icon-button';
import { ReliefTopAppBar } from './top-app-bar';

const meta = preview.meta({
  title: 'Top app bar',
  component: ReliefTopAppBar,
  decorators: [moduleMetadata({ imports: [ReliefTopAppBar, ReliefIconButton] })],
  args: { title: 'Inbox', variant: 'small', depth: 2 },
  argTypes: { variant: { control: 'inline-radio', options: ['small', 'center', 'large'] } },
  render: (args) => ({
    props: args,
    template: `
      <header rl-top-app-bar [title]="title" [variant]="variant" [depth]="depth" style="max-width: calc(var(--rl-u) * 260)">
        <button rl-bar-leading rl-icon-button icon="menu" label="Open navigation"></button>
        <button rl-bar-actions rl-icon-button icon="search" label="Search"></button>
        <button rl-bar-actions rl-icon-button icon="user" label="Account"></button>
      </header>
    `,
  }),
});

export const Small = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Inbox' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Open navigation' })).toBeEnabled();
  },
});
export const Center = meta.story({ args: { variant: 'center', title: 'Relief' } });
export const Large = meta.story({ args: { variant: 'large', title: 'Every pixel' } });

/** On a dense plane the title still comes closer by its depth, measured from the tiles as drawn. */
export const LargeOnDensePlane = meta.story({
  args: { variant: 'large', title: 'Every pixel' },
  parameters: { reliefPitch: 2 },
  play: async ({ args, canvasElement }) => {
    const bar = canvasElement.querySelector('header')!;
    const title = canvasElement.querySelector('.large')!;
    const tileOf = (element: Element) => tileGeometry(readPitch(element), devicePixelRatio).cssTile;
    await waitFor(() => expect(tileOf(title)).toBe(tileOf(bar) * Number(args.depth)));
  },
});
