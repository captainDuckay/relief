import { expect, fireEvent, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefMediaControls } from './media-controls';

const meta = preview.meta({
  component: ReliefMediaControls,
  args: {
    title: 'Pale planes',
    artist: 'The Tilers',
    picture: PROGRAM_PICTURES.music,
    playing: true,
    progress: 40,
    canPrevious: true,
    canNext: true,
    canSeek: false,
    canShow: false,
    toggled: fn(),
    previous: fn(),
    next: fn(),
    sought: fn(),
    shown: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="padding: calc(var(--rl-u) * 12); width: calc(var(--rl-u) * 120)">
        <rl-media-controls [title]="title" [artist]="artist" [picture]="picture" [playing]="playing" [progress]="progress" [canPrevious]="canPrevious" [canNext]="canNext" [canSeek]="canSeek" [canShow]="canShow" (sought)="sought($event)" (shown)="shown()" (toggled)="toggled()" (previous)="previous()" (next)="next()" />
      </div>`,
  }),
});

export const Playing = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Played' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Previous' }));
    await expect(args.toggled).toHaveBeenCalledOnce();
    await expect(args.next).toHaveBeenCalledOnce();
    await expect(args.previous).toHaveBeenCalledOnce();
  },
});

export const Paused = meta.story({ args: { playing: false } });

/** Radio has no end and nothing to skip to, and may come without a picture. */
export const Radio = meta.story({
  args: {
    title: 'Harbour Radio',
    artist: 'Live',
    picture: '',
    progress: null,
    canPrevious: false,
    canNext: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    await expect(canvas.queryByRole('progressbar')).toBeNull();
  },
});

/** The first of a record: there is only a next, any place in it can be gone to, and its name shows the program. */
export const FirstOfARecord = meta.story({
  args: { canPrevious: false, canSeek: true, canShow: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    fireEvent.input(canvas.getByRole('slider', { name: 'Played' }), { target: { value: '70' } });
    await expect(args.sought).toHaveBeenCalledWith(70);
    await userEvent.click(canvas.getByRole('button', { name: 'Show Pale planes' }));
    await expect(args.shown).toHaveBeenCalledOnce();
  },
});
