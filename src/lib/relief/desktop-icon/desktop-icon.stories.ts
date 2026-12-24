import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { BIG_ICON_NAMES } from '../core/big-icons';
import { ReliefDesktopIcon } from './desktop-icon';

const onOpened = fn();

const meta = preview.meta({
  beforeEach: () => {
    onOpened.mockClear();
  },
  title: 'Desktop icon',
  component: ReliefDesktopIcon,
  decorators: [moduleMetadata({ imports: [ReliefDesktopIcon] })],
  args: { icon: 'folder', label: 'Documents', selected: false },
  render: (args) => ({
    props: { ...args, onOpened },
    template: `<div style="padding: calc(var(--rl-u) * 12)"><button rl-desktop-icon [icon]="icon" [label]="label" [selected]="selected" (opened)="onOpened()"></button></div>`,
  }),
});

export const Folder = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.dblClick(canvas.getByRole('button', { name: 'Documents' }));
    await expect(onOpened).toHaveBeenCalled();
  },
});
export const Selected = meta.story({ args: { selected: true } });
export const AllIcons = meta.story({
  render: () => ({
    props: { names: BIG_ICON_NAMES, picked: 'trash-full' },
    template: `
      <div style="padding: calc(var(--rl-u) * 8); display: flex; flex-wrap: wrap; gap: calc(var(--rl-u) * 4)">
        @for (name of names; track name) {
          <button rl-desktop-icon [icon]="name" [label]="name" [selected]="picked === name" (click)="picked = name"></button>
        }
      </div>`,
  }),
});

/** A name that does not fit ends in an ellipsis; its button is still called by the full name. */
export const LongNames = meta.story({
  render: () => ({
    props: { names: ['Applications', 'Applications 2026', 'Minutes of the meeting in May'] },
    template: `
      <div style="padding: calc(var(--rl-u) * 8); display: flex; flex-wrap: wrap; gap: calc(var(--rl-u) * 4)">
        @for (name of names; track name) {
          <button rl-desktop-icon icon="folder" [label]="name" [selected]="$last"></button>
        }
      </div>`,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Applications 2026' })).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Minutes of the meeting in May' }),
    ).toBeVisible();
  },
});
