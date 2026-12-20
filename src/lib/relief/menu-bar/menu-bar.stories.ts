import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefIcon } from '../icon/icon';
import { ReliefMenuBar } from './menu-bar';

const onSelected = fn();

const meta = preview.meta({
  beforeEach: () => {
    onSelected.mockClear();
  },
  title: 'Menu bar',
  component: ReliefMenuBar,
  decorators: [moduleMetadata({ imports: [ReliefMenuBar, ReliefIcon] })],
  render: () => ({
    props: {
      onSelected,
      menus: [
        {
          label: 'File',
          items: [
            { value: 'new', label: 'New Folder', shortcut: '⌘N' },
            { value: 'close', label: 'Close Window', shortcut: '⌘W' },
          ],
        },
        { label: 'Edit', items: [{ value: 'copy', label: 'Copy', shortcut: '⌘C' }] },
        { label: 'Special', items: [{ value: 'empty', label: 'Empty Trash…' }] },
      ],
    },
    template: `
      <div style="min-height: calc(var(--rl-u) * 80)">
        <rl-menu-bar [menus]="menus" (selected)="onSelected($event.item.value)">
          <rl-icon rl-menu-bar-status name="bell" label="Notifications" />
        </rl-menu-bar>
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'File' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'New Folder' }));
    await expect(onSelected).toHaveBeenCalledWith('new');
  },
});

const manyMenus = [
  { label: 'File', items: [{ value: 'new', label: 'New Folder', shortcut: '⌘N' }] },
  { label: 'Edit', items: [{ value: 'copy', label: 'Copy', shortcut: '⌘C' }] },
  { label: 'View', items: [{ value: 'icons', label: 'As Icons' }] },
  { label: 'Special', items: [{ value: 'empty', label: 'Empty Trash…' }] },
  { label: 'Window', items: [{ value: 'minimize', label: 'Minimize', shortcut: '⌘M' }] },
  { label: 'Help', items: [{ value: 'shortcuts', label: 'Keyboard Shortcuts', shortcut: '⌘/' }] },
];

/** Too narrow for every menu: the ones on the right fold into More, under their names. */
export const Narrow = meta.story({
  render: () => ({
    props: { onSelected, menus: manyMenus },
    template: `
      <div style="min-height: calc(var(--rl-u) * 100); width: calc(var(--rl-pitch) * 190px)">
        <rl-menu-bar [menus]="menus" (selected)="onSelected($event.menu + ':' + $event.item.value)">
          <rl-icon rl-menu-bar-status name="bell" label="Notifications" />
        </rl-menu-bar>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const more = await canvas.findByRole('button', { name: 'More' });
    await expect(canvas.getByRole('button', { name: 'File' })).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Help' })).toBeNull();
    await userEvent.click(more);
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Keyboard Shortcuts' }));
    await expect(onSelected).toHaveBeenCalledWith('Help:shortcuts');
  },
});
