import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { hitAt, pointOnTiles } from '../../../stories/pointer';
import { measureText } from '../core/font';
import { FONT_METRICS } from '../core/constants';
import { tileGeometry } from '../core/functions';
import { readPitch } from '../core/painter';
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
