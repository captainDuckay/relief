import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefCandidates } from './candidates';

const meta = preview.meta({
  component: ReliefCandidates,
  args: {
    candidates: ['日本語', 'にほんご', 'ニホンゴ', '二本後'],
    chosen: 0,
    label: 'Suggestions for nihongo',
    picked: fn(),
    turned: fn(),
    dismissed: fn(),
  },
});

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const first = canvas.getByRole('option', { name: '日本語' });
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(canvas.getByRole('option', { name: 'ニホンゴ' }));
    await expect(args.picked).toHaveBeenLastCalledWith(2);
  },
});

/** The arrows show only where there is another page. */
export const SeveralPages = meta.story({
  args: {
    candidates: ['高', '校', '港', '公', '工', '口', '光', '広', '航'],
    chosen: 2,
    hasPrevious: true,
    hasNext: true,
    label: 'Suggestions for kou',
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(args.turned).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard('{PageUp}');
    await expect(args.turned).toHaveBeenLastCalledWith(-1);
  },
});

/** The list takes its keys from the field, which keeps the focus. */
export const WithATextField = meta.story({
  decorators: [moduleMetadata({ imports: [ReliefTextField] })],
  render: (args) => ({
    props: args,
    template: `
      <div style="width: calc(var(--rl-u) * 160)"><rl-text-field label="Name" /></div>
      <rl-candidates [candidates]="candidates" [label]="label" [(chosen)]="chosen" (picked)="picked($event)" (dismissed)="dismissed()" />`,
  }),
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByLabelText('Name');
    await userEvent.type(field, 'nihongo');
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('option', { name: 'にほんご' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.keyboard('{Enter}');
    await expect(args.picked).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard('3');
    await expect(args.picked).toHaveBeenLastCalledWith(2);
    await userEvent.click(canvas.getByRole('option', { name: '日本語' }));
    await expect(field).toHaveFocus();
    await expect(field).toHaveValue('nihongo');
    await userEvent.keyboard('{Escape}');
    await expect(args.dismissed).toHaveBeenCalled();
  },
});
