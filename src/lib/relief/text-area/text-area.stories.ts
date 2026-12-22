import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { measureText } from '../core/font';
import { FONT_METRICS } from '../core/constants';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
import { ReliefScrollArea } from '../scroll-area/scroll-area';
import { ReliefTextArea } from './text-area';

const pad = 5;
const lineHeight = FONT_METRICS.ascent + 6;

const meta = preview.meta({
  title: 'Text area',
  component: ReliefTextArea,
  args: {
    label: 'Note',
    value:
      'Every pixel is a small raised tile, lit from above.\nNothing is drawn smaller to look sharper.',
    placeholder: 'Write something',
    rows: 4,
    valueChange: fn(),
  },
  render: (args) => ({
    props: args,
    template: `<div style="padding: calc(var(--rl-u) * 10); width: calc(var(--rl-u) * 180)"><rl-text-area [label]="label" [placeholder]="placeholder" [rows]="rows" [(value)]="value" (valueChange)="valueChange($event)" /></div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const box = canvas.getByRole('textbox', { name: 'Note' }) as HTMLTextAreaElement;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
    await userEvent.keyboard(' Things that matter come closer.');
    await waitFor(() =>
      expect(args.valueChange).toHaveBeenLastCalledWith(expect.stringContaining('come closer.')),
    );
    await userEvent.keyboard('{ArrowUp}');
    await expect(box.selectionStart).toBeLessThan(box.value.length);
  },
});
export const PointerPlacesCaret = meta.story({
  parameters: { reliefPitch: 3.25 },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = canvas.getByRole('textbox', { name: 'Note' }) as HTMLTextAreaElement;
    const tiles = canvasElement.querySelector('rl-text-area rl-tiles')!;
    const drawn = tiles.getBoundingClientRect();
    const tile = tileGeometry(readPitch(tiles), devicePixelRatio).cssTile;
    const size = { width: drawn.width / tile, height: drawn.height / tile };
    const word = 'Every pixel';
    const coords = pointOnTiles(tiles, size, {
      x: pad + measureText(word),
      y: pad + lineHeight / 2,
    });
    await userEvent.pointer({ keys: '[MouseLeft]', target: hitAt(coords), coords });
    await waitFor(() => expect(box.selectionStart).toBe(word.length));
  },
});
export const Empty = meta.story({ args: { value: '' } });

/** A note longer than its scroll area, on a page that scrolls too. */
const longNote = {
  args: { value: Array.from({ length: 30 }, (_, i) => `Line ${i + 1}`).join('\n') },
  decorators: [moduleMetadata({ imports: [ReliefScrollArea] })],
  render: (args: object) => ({
    props: args,
    template: `
      <div data-testid="page" style="height: calc(var(--rl-u) * 120); overflow: auto">
        <rl-scroll-area label="Page" style="height: calc(var(--rl-u) * 90); width: calc(var(--rl-u) * 180)">
          <rl-text-area [label]="label" [placeholder]="placeholder" [rows]="rows" [(value)]="value" (valueChange)="valueChange($event)" />
        </rl-scroll-area>
        <div style="height: calc(var(--rl-u) * 90)"></div>
      </div>`,
  }),
};

function noteIn(canvasElement: HTMLElement) {
  const field = canvasElement.querySelector('textarea')!;
  const viewport = canvasElement.querySelector('.viewport')!;
  const tiles = canvasElement.querySelector('rl-text-area rl-tiles')!;
  const caretLine = () => {
    const tile = tileGeometry(readPitch(tiles), devicePixelRatio).cssTile;
    const row = field.value.slice(0, field.selectionStart).split('\n').length - 1;
    const top = tiles.getBoundingClientRect().top + (pad + row * lineHeight) * tile;
    return { row, top, bottom: top + lineHeight * tile };
  };
  return {
    field,
    viewport,
    /** Puts the caret at the end of a row, once the text is wrapped to the measured width. */
    async placeCaret(row: number) {
      await waitFor(() => expect(tiles.clientWidth).toBeGreaterThan(viewport.clientWidth / 2));
      const end = field.value
        .split('\n')
        .slice(0, row + 1)
        .join('\n').length;
      field.focus({ preventScroll: true });
      field.setSelectionRange(end, end);
    },
    /** Waits until the caret is on a row that touches this edge of the view, or is anywhere in it. */
    async expectCaretLine(row: number, edge?: 'top' | 'bottom') {
      await waitFor(async () => {
        const line = caretLine();
        const view = viewport.getBoundingClientRect();
        await expect(line.row).toBe(row);
        await expect(line.top).toBeGreaterThan(view.top - 1);
        await expect(line.bottom).toBeLessThan(view.bottom + 1);
        if (edge) await expect(Math.abs(line[edge] - view[edge])).toBeLessThan(1);
        // The browser scrolls to the native field by itself, so it has to be on the same line.
        const native = field.getBoundingClientRect();
        await expect(Math.abs(native.top - line.top)).toBeLessThan(1);
        await expect(Math.abs(native.bottom - line.bottom)).toBeLessThan(1);
      });
    },
  };
}

export const TypeAtEndInScrollArea = meta.story({
  ...longNote,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const note = noteIn(canvasElement);
    await note.placeCaret(29);
    await userEvent.keyboard('{Enter}{Enter}{Enter}Last');
    await note.expectCaretLine(32, 'bottom');
    await expect(canvas.getByTestId('page').scrollTop).toBe(0);
  },
});
export const EditMiddleInScrollArea = meta.story({
  ...longNote,
  play: async ({ canvasElement, step }) => {
    const note = noteIn(canvasElement);
    await note.placeCaret(14);
    // user-event wraps `value` and moves the caret to the end when Angular writes it back, which no
    // browser does. Typing with the browser's own editing also scrolls the way real keys do.
    Reflect.deleteProperty(note.field, 'value');
    await step('A line below the view comes in at the bottom', async () => {
      document.execCommand('insertText', false, 'x');
      await note.expectCaretLine(14, 'bottom');
    });
    await step('A visible line does not scroll', async () => {
      note.viewport.scrollTop += 2 * note.field.clientHeight;
      const before = note.viewport.scrollTop;
      document.execCommand('insertLineBreak');
      await note.expectCaretLine(15);
      await expect(note.viewport.scrollTop).toBe(before);
    });
    await step('A line above the view comes in at the top', async () => {
      note.viewport.scrollTop = note.viewport.scrollHeight;
      document.execCommand('insertText', false, 'y');
      await note.expectCaretLine(15, 'top');
    });
  },
});
export const ArrowKeysInScrollArea = meta.story({
  ...longNote,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const note = noteIn(canvasElement);
    await note.placeCaret(0);
    await userEvent.keyboard('{ArrowDown>12/}');
    await note.expectCaretLine(12, 'bottom');
    await userEvent.keyboard('{ArrowUp}');
    await note.expectCaretLine(11);
    await userEvent.keyboard('{ArrowUp>9/}');
    await note.expectCaretLine(2, 'top');
    await expect(canvas.getByTestId('page').scrollTop).toBe(0);
  },
});
