import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefListItem } from './list-item';

// A story-only handler: these components have no outputs of their own.
const onClick = fn();

const meta = preview.meta({
  beforeEach: () => {
    onClick.mockClear();
  },
  title: 'List item',
  component: ReliefListItem,
  decorators: [moduleMetadata({ imports: [ReliefListItem] })],
  args: {
    headline: 'Grace',
    supporting: 'The new planes are in',
    icon: 'user',
    trailing: '09:41',
    selected: false,
    divider: false,
  },
  render: (args) => ({
    props: { ...args, onClick },
    template: `
      <div style="width: calc(var(--rl-u) * 220)">
        <button rl-list-item [headline]="headline" [supporting]="supporting" [icon]="icon" [trailing]="trailing" [selected]="selected" [divider]="divider" (click)="onClick()"></button>
      </div>
    `,
  }),
});

export const TwoLine = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Grace/ }));
    await expect(onClick).toHaveBeenCalled();
  },
});
export const OneLine = meta.story({
  args: { headline: 'Display', supporting: '', icon: 'sliders', trailing: 'chevron' },
});
export const Selected = meta.story({ args: { selected: true } });
export const List = meta.story({
  render: () => ({
    template: `
      <div role="list" style="width: calc(var(--rl-u) * 220); display: flex; flex-direction: column">
        <div role="listitem"><button rl-list-item icon="sliders" headline="Display" trailing="chevron" divider></button></div>
        <div role="listitem"><button rl-list-item icon="bell" headline="Sound" trailing="chevron" divider></button></div>
        <div role="listitem"><button rl-list-item icon="user" headline="Profile" supporting="Ada Lovelace" trailing="chevron" divider></button></div>
        <div role="listitem"><button rl-list-item icon="moon" headline="Night mode" trailing="Off"></button></div>
      </div>
    `,
  }),
});
