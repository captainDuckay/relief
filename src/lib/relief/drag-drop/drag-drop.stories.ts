import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefDesktopIcon } from '../desktop-icon/desktop-icon';
import { ReliefText } from '../text/text';
import { ReliefDragLayer } from './drag-layer/drag-layer';
import { ReliefDraggable } from './draggable';
import { ReliefDropTarget } from './drop-target';
import { DragItem } from './models';

const onDropped = fn();
const onEnded = fn();

const files: DragItem[] = [
  { id: 'report', label: 'Report', bigIcon: 'text' },
  { id: 'moonrise', label: 'Moonrise', bigIcon: 'picture' },
  { id: 'tune', label: 'Tune', bigIcon: 'music' },
];

const announcer = () => document.querySelector('[data-rl-drag-announcer]');

const center = (el: Element) => {
  const box = el.getBoundingClientRect();
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
};

const meta = preview.meta({
  beforeEach: () => {
    onDropped.mockClear();
    onEnded.mockClear();
  },
  component: ReliefDraggable,
  decorators: [
    moduleMetadata({
      imports: [ReliefDraggable, ReliefDropTarget, ReliefDragLayer, ReliefDesktopIcon, ReliefText],
    }),
  ],
  render: () => ({
    props: {
      files,
      onDropped,
      onEnded,
      last: 'Drag a file onto a folder or the Trash.',
      picturesOnly: (item: DragItem) => item.bigIcon === 'picture',
    },
    template: `
      <div style="display: grid; gap: calc(var(--rl-u) * 12); padding: calc(var(--rl-u) * 4)">
        <div style="display: flex; gap: calc(var(--rl-u) * 6)">
          @for (file of files; track file.id) {
            <button
              rl-desktop-icon
              [icon]="file.bigIcon"
              [label]="file.label"
              [rlDraggable]="file"
              (dragEnded)="onEnded($event.target)"
            ></button>
          }
        </div>
        <div style="display: flex; gap: calc(var(--rl-u) * 6)">
          <button
            rl-desktop-icon
            icon="folder"
            label="Documents"
            rlDropTarget="documents"
            (dropped)="last = $event.item.label + ' went into Documents.'; onDropped($event.target)"
          ></button>
          <button
            rl-desktop-icon
            icon="folder"
            label="Pictures"
            rlDropTarget="pictures"
            [rlDropAccepts]="picturesOnly"
            (dropped)="last = $event.item.label + ' went into Pictures.'; onDropped($event.target)"
          ></button>
          <button
            rl-desktop-icon
            icon="trash"
            label="Trash"
            rlDropTarget="trash"
            (dropped)="last = $event.item.label + ' went into the Trash.'; onDropped($event.target)"
          ></button>
        </div>
        <rl-text [text]="last" />
        <rl-drag-layer />
      </div>`,
  }),
});

/** Space picks a file up, the arrow keys choose a folder, Enter drops it there. */
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    const report = canvas.getByRole('button', { name: 'Report' });
    report.focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(announcer()).toHaveTextContent('Picked up Report'));
    await expect(canvas.getByRole('button', { name: 'Documents' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(announcer()).toHaveTextContent('Over Trash'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(onDropped).toHaveBeenCalledWith('trash'));
    await expect(report).toHaveFocus();
    await expect(announcer()).toHaveTextContent('Dropped Report on Trash');
  },
});

/** Escape puts a picked-up file back, and nothing is dropped. */
export const Cancelled = meta.story({
  play: async ({ canvas, userEvent }) => {
    const tune = canvas.getByRole('button', { name: 'Tune' });
    tune.focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onEnded).toHaveBeenCalledWith(null));
    await expect(onDropped).not.toHaveBeenCalled();
    await expect(tune).toHaveFocus();
  },
});

/** Dragged with a pointer, the file lands on whatever folder is under it. */
export const Pointer = meta.story({
  play: async ({ canvas }) => {
    const picture = canvas.getByRole('button', { name: 'Moonrise' });
    const folder = canvas.getByRole('button', { name: 'Pictures' });
    const from = center(picture);
    const to = center(folder);
    await fireEvent.pointerDown(picture, { ...from, button: 0, pointerId: 1 });
    await fireEvent.pointerMove(document, { ...to, pointerId: 1 });
    await waitFor(() => expect(folder).toHaveAttribute('data-rl-drop', 'over'));
    await fireEvent.pointerUp(document, { ...to, pointerId: 1 });
    await waitFor(() => expect(onDropped).toHaveBeenCalledWith('pictures'));
    await expect(await canvas.findByText('Moonrise went into Pictures.')).toBeInTheDocument();
  },
});

/** A folder that takes only pictures is left out of the keyboard's choices for a text file. */
export const Refused = meta.story({
  play: async ({ canvas, userEvent }) => {
    const report = canvas.getByRole('button', { name: 'Report' });
    report.focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(announcer()).toHaveTextContent('2 places'));
    await expect(canvas.getByRole('button', { name: 'Pictures' })).not.toHaveAttribute(
      'data-rl-drop',
    );
    await userEvent.keyboard('{Escape}');
  },
});
