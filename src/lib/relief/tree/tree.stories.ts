import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { ReliefTree } from './tree';

const rowHeight = 16;
const indent = 11;
const iconStart = 13;

const meta = preview.meta({
  title: 'Tree',
  component: ReliefTree,
  args: {
    label: 'Folders',
    open: ['hd'],
    selected: 'hd',
    nodes: [
      {
        id: 'hd',
        label: 'Relief HD',
        icon: 'folder',
        children: [
          {
            id: 'apps',
            label: 'Applications',
            icon: 'folder',
            children: [{ id: 'paint', label: 'Paint', icon: 'sparkle' }],
          },
          { id: 'docs', label: 'Documents', icon: 'folder' },
        ],
      },
      { id: 'trash', label: 'Trash', icon: 'trash' },
    ],
  },
  render: (args) => ({
    props: args,
    template: `<div style="padding: calc(var(--rl-u) * 8); width: calc(var(--rl-u) * 120)"><div rl-tree [label]="label" [nodes]="nodes" [open]="open" [(selected)]="selected"></div></div>`,
  }),
});

export const PointerOnTriangle = meta.story({
  parameters: { reliefPitch: 3.25 },
  play: async ({ canvas, userEvent }) => {
    const row = canvas.getByRole('treeitem', { name: 'Applications' });
    const tiles = row.querySelector('rl-tiles')!;
    const drawn = tiles.getBoundingClientRect();
    const size = {
      width: (drawn.width / drawn.height) * rowHeight,
      height: rowHeight,
    };
    const level = 1;
    const onIcon = pointOnTiles(tiles, size, {
      x: iconStart + level * indent + 0.5,
      y: rowHeight / 2,
    });
    await userEvent.pointer({
      keys: '[MouseLeft]',
      target: hitAt(onIcon),
      coords: onIcon,
    });
    await expect(row).toHaveAttribute('aria-selected', 'true');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    const onTriangle = pointOnTiles(tiles, size, {
      x: 3 + level * indent + 3,
      y: rowHeight / 2,
    });
    await userEvent.pointer({
      keys: '[MouseLeft]',
      target: hitAt(onTriangle),
      coords: onTriangle,
    });
    await expect(row).toHaveAttribute('aria-expanded', 'true');
  },
});
export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('treeitem', { name: 'Relief HD' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('treeitem', { name: 'Applications' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(canvas.getByRole('treeitem', { name: 'Paint' })).toBeInTheDocument(),
    );
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(canvas.queryByRole('treeitem', { name: 'Paint' })).toBeNull());
  },
});
