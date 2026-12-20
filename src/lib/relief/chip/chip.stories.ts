import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefChip } from './chip';

const meta = preview.meta({
  title: 'Chip',
  component: ReliefChip,
  decorators: [moduleMetadata({ imports: [ReliefChip] })],
  args: { label: 'Violet', selected: false, disabled: false, icon: null, selectedChange: fn() },
  render: (args) => ({
    props: args,
    template: `<button rl-chip [label]="label" [icon]="icon" [selected]="selected" [disabled]="disabled" (selectedChange)="selectedChange($event)"></button>`,
  }),
});

export const Unselected = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const chip = canvas.getByRole('button', { name: 'Violet' });
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(args.selectedChange).toHaveBeenCalledWith(true);
  },
});
export const Selected = meta.story({ args: { selected: true } });
export const WithIcon = meta.story({ args: { label: 'Starred', icon: 'star' } });
export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Violet' })).toBeDisabled();
  },
});
export const Set = meta.story({
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: calc(var(--rl-u) * 2); max-width: calc(var(--rl-u) * 200)">
        @for (name of ['Violet', 'Indigo', 'Blue', 'Teal', 'Green', 'Amber', 'Orange', 'Red', 'Rose']; track name; let i = $index) {
          <button rl-chip [label]="name" [selected]="i === 0"></button>
        }
      </div>
    `,
  }),
});
