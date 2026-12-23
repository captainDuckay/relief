import { signal } from '@angular/core';
import { type StoryContext, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { paperMismatches } from '../../../stories/paper';
import { hitAt } from '../../../stories/pointer';
import { readPitch } from '../core/painter';
import { tileGeometry } from '../core/functions';
import { ReliefButton } from '../button/button';
import { ReliefDesktop } from '../desktop/desktop';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { KEPT_ON_DESKTOP_TILES, TITLE_BAR_HEIGHT_TILES, ZOOM_MARGIN_TILES } from './constants';
import { ReliefWindow } from './window';

const onClosed = fn();
const STANDARD_PITCH = 3;
const LARGE_PITCH = 6;
const pitch = signal(STANDARD_PITCH);

const tileOf = (element: Element) => tileGeometry(readPitch(element), devicePixelRatio).cssTile;

function desktopOf(canvasElement: HTMLElement) {
  const desktop = canvasElement.querySelector<HTMLElement>('rl-desktop')!;
  const resize = (width: number, height: number) => {
    desktop.style.width = `${width}px`;
    desktop.style.height = `${height}px`;
  };
  return { desktop, resize };
}

const expectToFill = (zoomed: Element, desktop: Element) =>
  waitFor(() => {
    const tile = tileOf(desktop);
    const inner = zoomed.getBoundingClientRect();
    const outer = desktop.getBoundingClientRect();
    const farGaps = [outer.right - inner.right, outer.bottom - inner.bottom];
    expect(inner.left - outer.left).toBeCloseTo(ZOOM_MARGIN_TILES * tile, 0);
    expect(inner.top - outer.top).toBeCloseTo(ZOOM_MARGIN_TILES * tile, 0);
    for (const gap of farGaps) {
      expect(gap).toBeGreaterThanOrEqual(ZOOM_MARGIN_TILES * tile);
      expect(gap).toBeLessThan((ZOOM_MARGIN_TILES + 3) * tile);
    }
  });

const expectWithinReach = (moved: Element, desktop: Element) =>
  waitFor(() => {
    const tile = tileOf(desktop);
    const inner = moved.getBoundingClientRect();
    const outer = desktop.getBoundingClientRect();
    expect(outer.right - inner.left).toBeGreaterThanOrEqual(KEPT_ON_DESKTOP_TILES * tile);
    expect(outer.bottom - inner.top).toBeGreaterThanOrEqual(TITLE_BAR_HEIGHT_TILES * tile);
  });

const scrolledText = Array(8).fill('A window whose content scrolls.').join(' ');

const boxOf = (root: Element, selector: string): DOMRect =>
  root.querySelector(selector)!.getBoundingClientRect();

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const centreOf = (box: DOMRect) => ({
  clientX: box.left + box.width / 2,
  clientY: box.top + box.height / 2,
});

const meta = preview.meta({
  beforeEach: () => {
    onClosed.mockClear();
  },
  title: 'Window',
  component: ReliefWindow,
  decorators: [
    moduleMetadata({
      imports: [ReliefWindow, ReliefDesktop, ReliefScrollArea, ReliefText, ReliefButton],
    }),
  ],
  parameters: { reliefBare: true },
  render: () => ({
    props: { onClosed },
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Notes" [x]="12" [y]="10" [width]="150" [height]="80">
          <rl-text text="An inactive window keeps only its title." fill />
        </rl-window>
        <rl-window title="Tiles" [x]="60" [y]="40" [width]="160" [height]="90" (closed)="onClosed()">
          <rl-text text="The active window has stripes, a close box, a zoom box and a grip." fill />
        </rl-window>
      </rl-desktop>`,
  }),
});

export const Stacked = meta.story({
  play: async ({ canvas, userEvent }) => {
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    await expect(tiles).toHaveClass('active');
    await userEvent.click(notes);
    await waitFor(() => expect(notes).toHaveClass('active'));
    await expect(tiles).not.toHaveClass('active');
  },
});

export const DragFollowsPointer = meta.story({
  parameters: { reliefPitch: 3.25 },
  play: async ({ canvas, userEvent }) => {
    const moved = canvas.getByRole('dialog', { name: 'Tiles' });
    const title = canvas.getByLabelText('Move Tiles with the arrow keys');
    const tile = tileGeometry(readPitch(moved), devicePixelRatio).cssTile;
    const before = moved.getBoundingClientRect();
    const grab = title.getBoundingClientRect();
    const start = {
      clientX: grab.left + grab.width / 2,
      clientY: grab.top + grab.height / 2,
    };
    const pull = { x: -90, y: -45 };
    const end = {
      clientX: start.clientX + pull.x,
      clientY: start.clientY + pull.y,
    };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: title, coords: start },
      { target: title, coords: end },
      { keys: '[/MouseLeft]', target: title, coords: end },
    ]);
    await waitFor(() => {
      const after = moved.getBoundingClientRect();
      expect(Math.abs(after.left - before.left - pull.x)).toBeLessThanOrEqual(tile / 2);
      expect(Math.abs(after.top - before.top - pull.y)).toBeLessThanOrEqual(tile / 2);
    });
  },
});
export const Keyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const before = tiles.style.left;
    canvas.getByLabelText('Move Tiles with the arrow keys').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(tiles.style.left).not.toBe(before));
    await userEvent.click(canvas.getByRole('button', { name: 'Close Tiles' }));
    await expect(onClosed).toHaveBeenCalled();
  },
});

export const FocusPastEdge = meta.story({
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh; width: calc(var(--rl-u) * 200)">
        <rl-window title="Draft" [x]="120" [y]="10" [width]="200" [height]="60">
          <div class="rl-row">
            <button rl-button label="Save"></button>
            <button rl-button label="Send"></button>
            <button rl-button label="Print"></button>
          </div>
        </rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const desktop = canvasElement.querySelector('rl-desktop')!;
    const draft = canvas.getByRole('dialog', { name: 'Draft' });
    const hidden = canvas.getByRole('button', { name: 'Print' });
    const edge = desktop.getBoundingClientRect().right;
    await waitFor(() => expect(hidden.getBoundingClientRect().left).toBeGreaterThan(edge));
    const before = draft.getBoundingClientRect();

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await userEvent.tab();
    await userEvent.tab();

    await expect(hidden).toHaveFocus();
    await expect(desktop.scrollLeft).toBe(0);
    await expect(desktop.scrollTop).toBe(0);
    const after = draft.getBoundingClientRect();
    await expect(after.left).toBe(before.left);
    await expect(after.top).toBe(before.top);
  },
});

export const ZoomedFollowsDesktop = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const { desktop, resize } = desktopOf(canvasElement);
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    resize(900, 600);
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom Tiles' }));
    await expectToFill(tiles, desktop);
    resize(480, 360);
    await expectToFill(tiles, desktop);
    resize(1000, 700);
    await expectToFill(tiles, desktop);
  },
});

export const ZoomedFollowsPitch = meta.story({
  beforeEach: () => {
    pitch.set(STANDARD_PITCH);
  },
  decorators: [moduleMetadata({ imports: [ReliefSurface] })],
  render: () => ({
    props: { pitch },
    template: `
      <rl-surface [pitch]="pitch()">
        <rl-desktop style="height: 100vh">
          <rl-window title="Tiles" [x]="20" [y]="20" [width]="160" [height]="90">
            <rl-text text="A zoomed window fills the desktop at every pitch." fill />
          </rl-window>
        </rl-desktop>
      </rl-surface>`,
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const { desktop } = desktopOf(canvasElement);
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom Tiles' }));
    await expectToFill(tiles, desktop);
    for (const next of [LARGE_PITCH, STANDARD_PITCH]) {
      pitch.set(next);
      await waitFor(() => expect(readPitch(desktop)).toBe(next));
      await expectToFill(tiles, desktop);
    }
  },
});

export const BroughtBackWithinReach = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const { desktop, resize } = desktopOf(canvasElement);
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const { left, top, width, height } = notes.getBoundingClientRect();
    resize(200, 130);
    await expectWithinReach(tiles, desktop);
    await expect(notes.getBoundingClientRect()).toMatchObject({ left, top, width, height });
  },
});

export const RestoredWithinReach = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const { desktop, resize } = desktopOf(canvasElement);
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const { left, top, width, height } = tiles.getBoundingClientRect();
    const toggleZoom = async (name: string) =>
      userEvent.click(await canvas.findByRole('button', { name }));

    await toggleZoom('Zoom Tiles');
    await expectToFill(tiles, desktop);
    resize(700, 500);
    await expectToFill(tiles, desktop);
    await toggleZoom('Restore Tiles');
    await waitFor(() =>
      expect(tiles.getBoundingClientRect()).toMatchObject({ left, top, width, height }),
    );

    await toggleZoom('Zoom Tiles');
    resize(300, 200);
    await expectToFill(tiles, desktop);
    await toggleZoom('Restore Tiles');
    await waitFor(() => expect(tiles.getBoundingClientRect()).toMatchObject({ width, height }));
    await expectWithinReach(tiles, desktop);
  },
});

/** A pale window on a deep plane: its paper stops where its outline and hard shadow do. */
export const PaperFollowsOutline = meta.story({
  parameters: { reliefPitch: 4 },
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Notes" [x]="12" [y]="8" [width]="150" [height]="90" />
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    await waitFor(() => expect(paperMismatches(notes)).toEqual([]));
  },
});

/** At a fractional pitch, with the rolled-up window's outline too. */
export const PaperFollowsOutlineRolledUp = meta.story({
  parameters: { reliefPitch: 3.25 },
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Notes" collapsed [x]="12" [y]="8" [width]="150" [height]="90" />
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    await waitFor(() => expect(paperMismatches(notes)).toEqual([]));
  },
});

export const WithScrollArea = meta.story({
  render: () => ({
    props: { scrolledText },
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Notes" [x]="12" [y]="10" [width]="150" [height]="90">
          <rl-scroll-area label="Notes text" style="height: 100%">
            <rl-text [text]="scrolledText" fill />
          </rl-scroll-area>
        </rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const notes = canvas.getByRole('dialog', { name: 'Notes' });
    const text = canvas.getByLabelText('Notes text');
    const expectClearOfGrip = () =>
      waitFor(() => {
        const bar = boxOf(notes, '.bar rl-tiles');
        const area = boxOf(notes, 'rl-scroll-area');
        expect(overlaps(bar, boxOf(notes, '.grip'))).toBe(false);
        expect(bar.height).toBeGreaterThan(area.height * 0.7);
      });
    await expectClearOfGrip();

    const bar = boxOf(notes, '.bar rl-tiles');
    const downArrow = centreOf(new DOMRect(bar.left, bar.bottom - bar.width, bar.width, bar.width));
    const before = boxOf(notes, '.grip');
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: hitAt(downArrow), coords: downArrow },
      { keys: '[/MouseLeft]', target: hitAt(downArrow), coords: downArrow },
    ]);
    await waitFor(() => expect(text.scrollTop).toBeGreaterThan(0));
    await expect(boxOf(notes, '.grip')).toEqual(before);

    const grip = centreOf(before);
    const pulled = { clientX: grip.clientX + 60, clientY: grip.clientY + 45 };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: hitAt(grip), coords: grip },
      { target: hitAt(grip), coords: pulled },
      { keys: '[/MouseLeft]', target: hitAt(grip), coords: pulled },
    ]);
    await waitFor(() => expect(boxOf(notes, '.grip').top).toBeGreaterThan(before.top));
    await expectClearOfGrip();
  },
});

export const PanesBesideGrip = meta.story({
  render: () => ({
    props: { scrolledText },
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Panes" [x]="12" [y]="10" [width]="220" [height]="90">
          <div style="display: flex; height: 100%; gap: calc(var(--rl-u) * 3)">
            <rl-scroll-area label="Left" style="flex: 1">
              <rl-text [text]="scrolledText" fill />
            </rl-scroll-area>
            <rl-scroll-area label="Right" style="flex: 1">
              <rl-text [text]="scrolledText" fill />
            </rl-scroll-area>
          </div>
        </rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    const panes = canvas.getByRole('dialog', { name: 'Panes' });
    await waitFor(() => {
      const [left, right] = Array.from(panes.querySelectorAll('.bar rl-tiles'), (bar) =>
        bar.getBoundingClientRect(),
      );
      expect(left.bottom).toBeCloseTo(boxOf(panes, 'rl-scroll-area').bottom, 0);
      expect(overlaps(right, boxOf(panes, '.grip'))).toBe(false);
    });
  },
});

export const FixedSizeWithScrollArea = meta.story({
  render: () => ({
    props: { scrolledText },
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Fixed" [x]="12" [y]="10" [width]="150" [height]="90" [resizable]="false">
          <rl-scroll-area label="Fixed text" style="height: 100%">
            <rl-text [text]="scrolledText" fill />
          </rl-scroll-area>
        </rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    const fixed = canvas.getByRole('dialog', { name: 'Fixed' });
    await waitFor(() =>
      expect(boxOf(fixed, '.bar rl-tiles').bottom).toBeCloseTo(
        boxOf(fixed, 'rl-scroll-area').bottom,
        0,
      ),
    );
  },
});

/** Everything that can be done with a window, from a right-click on its title bar or Shift+F10. */
export const FromItsMenu = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const { desktop, resize } = desktopOf(canvasElement);
    resize(960, 600);
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const before = tiles.getBoundingClientRect();
    const choose = async (name: string) => {
      canvas.getByLabelText('Move Tiles with the arrow keys').focus();
      await userEvent.keyboard('{Shift>}{F10}{/Shift}');
      await userEvent.click(await canvas.findByRole('menuitem', { name }));
    };
    const centre = desktop.getBoundingClientRect().width / 2;

    await choose('Fill the right half');
    await waitFor(() => expect(tiles.getBoundingClientRect().left).toBeGreaterThanOrEqual(centre));
    await choose('Fill the left half');
    await waitFor(() => expect(tiles.getBoundingClientRect().right).toBeLessThanOrEqual(centre));
    await choose('Restore');
    await waitFor(() =>
      expect(tiles.getBoundingClientRect()).toMatchObject({
        left: before.left,
        width: before.width,
      }),
    );
    await choose('Close');
    await expect(onClosed).toHaveBeenCalledOnce();
  },
});

export const MenuOpen = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: canvas.getByLabelText('Move Tiles with the arrow keys'),
    });
    await expect(await canvas.findByRole('menu', { name: 'Tiles' })).toBeVisible();
  },
});

const program = `<div style="height: 100%; background: #fff; color: #1f2937; font: 16px sans-serif; padding: 24px; box-sizing: border-box">A program draws everything in here itself.</div>`;

/** A program's own content reaches the frame, which is then what resizes the window. */
export const ProgramInside = meta.story({
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window title="Writer" flush minimizable [x]="12" [y]="10" [width]="200" [height]="110" [minWidth]="150" [minHeight]="80">${program}</rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const writer = canvas.getByRole('dialog', { name: 'Writer' });
    const tile = tileOf(writer);
    const box = writer.getBoundingClientRect();
    const start = { clientX: box.right - 1, clientY: box.top + box.height / 2 };
    const end = { clientX: start.clientX - box.width, clientY: start.clientY };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: hitAt(start), coords: start },
      { target: hitAt(start), coords: end },
      { keys: '[/MouseLeft]', target: hitAt(start), coords: end },
    ]);
    await waitFor(() => expect(writer.getBoundingClientRect().width).toBeCloseTo(150 * tile, 0));
    await expect(writer.getBoundingClientRect().height).toBe(box.height);
  },
});

/** A film or a game gets the whole screen, with nothing of the desktop left. */
export const Fullscreen = meta.story({
  render: () => ({
    template: `
      <rl-desktop style="height: 60vh; margin-top: 10vh">
        <rl-window title="Film" flush fullscreen [x]="12" [y]="10" [width]="200" [height]="110">${program}</rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas }) => {
    const film = canvas.getByRole('dialog', { name: 'Film' });
    await expect(film.getBoundingClientRect()).toMatchObject({
      x: 0,
      y: 0,
      width: innerWidth,
      height: innerHeight,
    });
    await expect(canvas.queryByRole('button', { name: 'Close Film' })).toBeNull();
  },
});

const desk = `
  <rl-desktop style="height: 100vh">
    <rl-window title="Notes" [x]="40" [y]="30" [width]="150" [height]="80">
      <rl-text text="Drop a window on the side of the desktop to fill that half." fill />
    </rl-window>
    <rl-window title="Tiles" [x]="80" [y]="50" [width]="160" [height]="90">
      <rl-text text="In a corner it fills a quarter, at the top everything." fill />
    </rl-window>
  </rl-desktop>`;

/** Holds the title bar of Tiles and gives back a way to move the pointer and to let go. */
async function holdTiles(
  canvas: StoryContext['canvas'],
  canvasElement: HTMLElement,
  userEvent: StoryContext['userEvent'],
) {
  const title = canvas.getByLabelText('Move Tiles with the arrow keys');
  const box = title.getBoundingClientRect();
  const desktop = canvasElement.querySelector('rl-desktop')!.getBoundingClientRect();
  let at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  await userEvent.pointer({ keys: '[MouseLeft>]', target: title, coords: at });
  return {
    desktop,
    moveTo: async (clientX: number, clientY: number) => {
      at = { clientX, clientY };
      await userEvent.pointer({ target: title, coords: at });
    },
    letGo: () => userEvent.pointer({ keys: '[/MouseLeft]', target: title, coords: at }),
  };
}

/** Dropped at a side it fills that half; pulled off again it has its old size. */
export const DroppedAtASide = meta.story({
  render: () => ({ template: desk }),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const tiles = canvas.getByRole('dialog', { name: 'Tiles' });
    const before = tiles.getBoundingClientRect();
    const landing = () => canvasElement.querySelector('.landing');

    await step('The place it would land is shown while it is held', async () => {
      const held = await holdTiles(canvas, canvasElement, userEvent);
      await held.moveTo(held.desktop.right - 1, held.desktop.height / 2);
      await waitFor(() => expect(landing()).not.toBeNull());
      await expect(landing()!.getBoundingClientRect().left).toBeGreaterThan(
        held.desktop.width / 2 - tileOf(tiles),
      );
      await held.letGo();
      await waitFor(() => expect(landing()).toBeNull());
      await waitFor(() =>
        expect(tiles.getBoundingClientRect().left).toBeGreaterThanOrEqual(held.desktop.width / 2),
      );
    });

    await step('Pulled off, it is as big as before', async () => {
      const held = await holdTiles(canvas, canvasElement, userEvent);
      await held.moveTo(held.desktop.width / 2, held.desktop.height / 2);
      await held.letGo();
      await waitFor(() =>
        expect(tiles.getBoundingClientRect()).toMatchObject({
          width: before.width,
          height: before.height,
        }),
      );
    });

    await step('At the top it fills the desktop', async () => {
      const held = await holdTiles(canvas, canvasElement, userEvent);
      await held.moveTo(held.desktop.width / 2, held.desktop.top);
      await held.letGo();
      await expectToFill(tiles, canvasElement.querySelector('rl-desktop')!);
    });
  },
});

/** The dotted sheet shows where the window goes when it is let go. */
export const LandingInACorner = meta.story({
  render: () => ({ template: desk }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const held = await holdTiles(canvas, canvasElement, userEvent);
    await held.moveTo(held.desktop.left + 1, held.desktop.bottom - 4);
    await waitFor(() => expect(canvasElement.querySelector('.landing')).not.toBeNull());
    const sheet = canvasElement.querySelector('.landing')!.getBoundingClientRect();
    await expect(sheet.width).toBeLessThan(held.desktop.width / 2);
    await expect(sheet.height).toBeLessThan(held.desktop.height / 2);
    await expect(sheet.top).toBeGreaterThan(held.desktop.height / 2 - tileOf(canvasElement));
  },
});

const musicBar = `
  <div style="height: 100%; background: #fff7ed; color: #1f2937; font: 16px sans-serif">
    <div data-testid="bar" style="background: #fed7aa; padding: 10px 16px; cursor: grab" (pointerdown)="music.follow()">Music</div>
    <p style="margin: 24px 16px">This program will not leave its title bar to anyone.</p>
  </div>`;

/** A program that insists on its own title bar gets the frame alone, and moves by that bar. */
export const OwnTitleBar = meta.story({
  render: () => ({
    template: `
      <rl-desktop style="height: 100vh">
        <rl-window #music title="Music" flush bare [x]="30" [y]="24" [width]="190" [height]="100">${musicBar}</rl-window>
      </rl-desktop>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const music = canvas.getByRole('dialog', { name: 'Music' });
    await expect(canvas.queryByRole('button', { name: 'Close Music' })).toBeNull();
    const bar = canvas.getByTestId('bar');
    const before = music.getBoundingClientRect();
    const from = centreOf(bar.getBoundingClientRect());
    const to = { clientX: from.clientX + 90, clientY: from.clientY + 60 };
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: bar, coords: from },
      { target: bar, coords: { clientX: from.clientX + 1, clientY: from.clientY } },
      { target: bar, coords: to },
      { keys: '[/MouseLeft]', target: bar, coords: to },
    ]);
    const tile = tileOf(music);
    await waitFor(() => {
      const after = music.getBoundingClientRect();
      expect(Math.abs(after.left - before.left - 90)).toBeLessThanOrEqual(tile);
      expect(Math.abs(after.top - before.top - 60)).toBeLessThanOrEqual(tile);
    });
    await userEvent.pointer({ target: bar, coords: from });
    await expect(
      Math.abs(music.getBoundingClientRect().left - before.left - 90),
    ).toBeLessThanOrEqual(tile);
  },
});
