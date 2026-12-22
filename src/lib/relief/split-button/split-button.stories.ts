import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefSplitButton } from './split-button';

const onActivated = fn();
const onSelected = fn();

const ITEMS = [
  { value: 'pale', label: 'Send as Pale', icon: 'sun' },
  { value: 'night', label: 'Send as Night', icon: 'moon' },
  { divider: true },
  { value: 'later', label: 'Send later', icon: 'clock', shortcut: '⌘L' },
] as const;

const meta = preview.meta({
  beforeEach: () => {
    onActivated.mockClear();
    onSelected.mockClear();
  },
  title: 'Split button',
  component: ReliefSplitButton,
  decorators: [moduleMetadata({ imports: [ReliefSplitButton] })],
  args: {
    label: 'Send',
    icon: 'arrow-left',
    variant: 'filled',
    size: 'md',
    moreLabel: 'More ways to send',
    disabled: false,
  },
  render: (args) => ({
    props: { ...args, items: ITEMS, onActivated, onSelected },
    template: `
      <div style="padding: calc(var(--rl-u) * 8) calc(var(--rl-u) * 8) calc(var(--rl-u) * 60); display: flex; gap: calc(var(--rl-u) * 8); justify-content: center">
        <rl-split-button [label]="label" [icon]="icon" [variant]="variant" [size]="size" [moreLabel]="moreLabel" [disabled]="disabled"
          [items]="items" (activated)="onActivated()" (selected)="onSelected($event.value)" />
      </div>`,
  }),
});

export const Filled = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(onActivated).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'More ways to send' }));
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Send later' }));
    await expect(onSelected).toHaveBeenCalledWith('later');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
  },
});

export const Open = meta.story({
  args: { variant: 'tonal' },
  play: async ({ canvas, userEvent }) => {
    const more = canvas.getByRole('button', { name: 'More ways to send' });
    more.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(canvas.getByRole('menuitem', { name: 'Send as Pale' })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('menuitem', { name: 'Send as Night' })).toHaveFocus();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
  },
});

export const Disabled = meta.story({
  args: { variant: 'outlined', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'More ways to send' })).toBeDisabled();
  },
});

export const Variants = meta.story({
  render: () => ({
    props: { items: ITEMS },
    template: `
      <div style="padding: calc(var(--rl-u) * 8); display: flex; flex-wrap: wrap; gap: calc(var(--rl-u) * 6); align-items: center; justify-content: center">
        <rl-split-button label="Filled" variant="filled" [items]="items" moreLabel="More filled" />
        <rl-split-button label="Tonal" variant="tonal" [items]="items" moreLabel="More tonal" />
        <rl-split-button label="Outlined" variant="outlined" [items]="items" moreLabel="More outlined" />
        <rl-split-button label="Elevated" variant="elevated" icon="star" [items]="items" moreLabel="More elevated" />
        <rl-split-button label="Small" size="sm" [items]="items" moreLabel="More small" />
        <rl-split-button label="Large" size="lg" icon="sparkle" [items]="items" moreLabel="More large" />
      </div>`,
  }),
});
