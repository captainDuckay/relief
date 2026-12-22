import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefDesktop } from '../desktop/desktop';
import { ReliefDesktopIcon } from '../desktop-icon/desktop-icon';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefText } from '../text/text';
import { ReliefWindow } from '../window/window';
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

const dragOnto = async (item: Element, target: Element) => {
  const to = { ...center(target), pointerId: 1 };
  await fireEvent.pointerDown(item, { ...center(item), button: 0, pointerId: 1 });
  await fireEvent.pointerMove(document, to);
  await fireEvent.pointerUp(document, to);
};

const meta = preview.meta({
  beforeEach: () => {
    onDropped.mockClear();
    onEnded.mockClear();
  },
  component: ReliefDraggable,
  decorators: [
    moduleMetadata({
      imports: [
        ReliefDesktop,
        ReliefDesktopIcon,
        ReliefDraggable,
        ReliefDragLayer,
        ReliefDropTarget,
        ReliefScrollArea,
        ReliefText,
        ReliefWindow,
      ],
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
    // The ghost and the highlight are now drawn under the pointer, and must not take the drop.
    await fireEvent.pointerMove(document, { ...to, clientX: to.clientX + 1, pointerId: 1 });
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

/** A window covers the Trash, so a file let go there is put back instead of thrown away. */
export const BehindWindow = meta.story({
  render: () => ({
    props: { file: files[0], onDropped, onEnded },
    template: `
      <rl-desktop style="height: 100vh">
        <button
          rl-desktop-icon
          icon="text"
          label="Report"
          [rlDraggable]="file"
          (dragEnded)="onEnded($event.target)"
          style="position: absolute; left: 0; top: 0"
        ></button>
        <button
          rl-desktop-icon
          icon="trash"
          label="Trash"
          rlDropTarget="trash"
          (dropped)="onDropped($event.target)"
          style="position: absolute; left: calc(var(--rl-u) * 110); top: calc(var(--rl-u) * 40)"
        ></button>
        <rl-window title="Notes" [x]="90" [y]="8" [width]="110" [height]="100">
          <rl-text text="The Trash is behind this window." fill />
        </rl-window>
        <rl-drag-layer />
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    await dragOnto(
      canvas.getByRole('button', { name: 'Report' }),
      canvas.getByRole('button', { name: 'Trash' }),
    );
    await waitFor(() => expect(onEnded).toHaveBeenCalledWith(null));
    await expect(onDropped).not.toHaveBeenCalled();
  },
});

/** A folder scrolled out of a scroll area takes nothing until it is scrolled into view. */
export const ScrolledOut = meta.story({
  render: () => ({
    props: { file: files[0], folders: ['Letters', 'Pictures', 'Music'], onDropped, onEnded },
    template: `
      <div style="display: flex; gap: calc(var(--rl-u) * 12); height: 100vh">
        <button
          rl-desktop-icon
          icon="text"
          label="Report"
          [rlDraggable]="file"
          (dragEnded)="onEnded($event.target)"
          style="align-self: start"
        ></button>
        <rl-scroll-area
          label="Folders"
          style="height: calc(var(--rl-u) * 60); width: calc(var(--rl-u) * 100)"
        >
          @for (folder of folders; track folder) {
            <button
              rl-desktop-icon
              icon="folder"
              [label]="folder"
              [rlDropTarget]="folder"
              (dropped)="onDropped($event.target)"
              style="display: block"
            ></button>
          }
        </rl-scroll-area>
        <rl-drag-layer />
      </div>`,
  }),
  play: async ({ canvas }) => {
    const report = canvas.getByRole('button', { name: 'Report' });
    const music = canvas.getByRole('button', { name: 'Music' });
    await dragOnto(report, music);
    await waitFor(() => expect(onEnded).toHaveBeenLastCalledWith(null));
    await expect(onDropped).not.toHaveBeenCalled();

    music.scrollIntoView();
    await dragOnto(report, music);
    await waitFor(() => expect(onDropped).toHaveBeenCalledWith('Music'));
  },
});
