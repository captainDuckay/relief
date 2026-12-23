import preview from '../../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../../stories/program-pictures';
import { ReliefMenuBarButton } from './menu-bar-button';

const meta = preview.meta({
  component: ReliefMenuBarButton,
  args: { label: '14:20', name: '', icon: null, picture: '', marked: false, open: false },
  render: (args) => ({
    props: args,
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-menu-bar-button [label]="label" [name]="name" [icon]="icon" [picture]="picture" [marked]="marked" [open]="open"></button>
      </div>`,
  }),
});

export const Resting = meta.story({});
export const Open = meta.story({ args: { open: true } });
export const WithAnIcon = meta.story({ args: { icon: 'bell', name: '14:20, new notifications' } });

/** A program's own icon, with a dot when it wants to be looked at. */
export const WantsAttention = meta.story({
  args: { label: 'Web is sharing', picture: PROGRAM_PICTURES.browser, marked: true },
});
