import { expect, fn, waitFor } from 'storybook/test';
import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefDialog } from '../dialog/dialog';
import { ReliefSearch } from './search';

const suggestions = [
  { label: 'Pale planes', icon: 'sun', detail: 'Tone' },
  { label: 'Night planes', icon: 'moon', detail: 'Tone' },
  { label: 'Pitch', icon: 'sliders', detail: 'Display' },
  { label: 'Paint brush', icon: 'sparkle', detail: 'Paint' },
  { label: 'Pattern library', icon: 'folder', detail: 'Paint' },
  { label: 'Planes shared with me', icon: 'user' },
  { label: 'Alarm clock', icon: 'clock', detail: 'General' },
] as const;

const meta = preview.meta({
  title: 'Search',
  component: ReliefSearch,
  parameters: { reliefPitch: 4 },
  args: {
    value: '',
    placeholder: 'Search settings',
    label: 'Search settings',
    width: 200,
    suggestions: [...suggestions],
    picked: fn(),
    submitted: fn(),
  },
  decorators: [
    (story) => ({
      ...story(),
      template: `<div style="min-height: calc(var(--rl-u) * 150)">${story().template ?? '<rl-search />'}</div>`,
    }),
  ],
});

export const Empty = meta.story({});
export const Suggesting = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole('combobox', { name: 'Search settings' });
    await userEvent.click(input);
    await userEvent.type(input, 'pla');
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
    // Starts-with matches come first: Planes shared…, then Pale, then Night.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-1$/));
    await userEvent.keyboard('{Enter}');
    await expect(args.picked).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Pale planes' }),
    );
    await userEvent.keyboard('{Backspace}');
    await userEvent.keyboard('{ArrowDown}');
  },
});
export const Clear = meta.story({
  args: { value: 'Pitch' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(canvas.getByRole('combobox')).toHaveValue('');
  },
});

/** The expanded search view: a full-screen dialog with the field on top and results in the flow. */
export const SearchView = meta.story({
  parameters: { reliefBare: true, reliefPitch: 2 },
  decorators: [moduleMetadata({ imports: [ReliefSearch, ReliefDialog, ReliefButton] })],
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="tonal" icon="search" label="Search settings" (click)="open = true"></button>
      </div>
      <dialog rl-dialog title="Search" fullscreen [(open)]="open">
        <rl-search list="inline" [width]="0" label="Search settings" placeholder="Search settings" [suggestions]="suggestions" (picked)="open = false" />
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Search settings' }));
    const input = await waitFor(() => canvas.getByRole('combobox', { name: 'Search settings' }));
    await expect(canvas.getAllByRole('option').length).toBeGreaterThan(0);
    await userEvent.type(input, 'night');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(1));
  },
});
