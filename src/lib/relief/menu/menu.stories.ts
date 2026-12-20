import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefMenu } from './menu';

const items = [
  { value: 'undo', label: 'Undo', shortcut: '⌘Z' },
  { divider: true },
  { value: 'cut', label: 'Cut', shortcut: '⌘X' },
  { value: 'copy', label: 'Copy', shortcut: '⌘C' },
  { value: 'paste', label: 'Paste', shortcut: '⌘V' },
  { value: 'clear', label: 'Clear', disabled: true },
];

const meta = preview.meta({
  title: 'Menu',
  component: ReliefMenu,
  args: { label: 'Edit', items, variant: 'button', selected: fn() },
  parameters: { reliefPitch: 3 },
});

export const Button = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Copy' }));
    await expect(args.selected).toHaveBeenCalledWith(expect.objectContaining({ value: 'copy' }));
  },
});
export const Bar = meta.story({
  args: {
    variant: 'bar',
    label: 'File',
    items: [
      { value: 'new', label: 'New plane', icon: 'plus', shortcut: '⌘N' },
      { value: 'open', label: 'Open…', icon: 'folder' },
      { divider: true },
      { value: 'close', label: 'Close', checked: true },
    ],
  },
});
export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Edit' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menu')).toBeVisible();
  },
});
