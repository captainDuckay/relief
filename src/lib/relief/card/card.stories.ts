import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ReliefText } from '../text/text';
import { ReliefCard } from './card';

const meta = preview.meta({
  title: 'Card',
  component: ReliefCard,
  decorators: [moduleMetadata({ imports: [ReliefCard, ReliefText] })],
  args: { title: 'Display', variant: 'window', closable: true },
  render: (args) => ({
    props: args,
    template: `
      <rl-card [title]="title" [variant]="variant" [closable]="closable" style="width: calc(var(--rl-u) * 200)">
        <rl-text text="A card is a frame of tiles around ordinary content. It fills the width it is given." [maxWidth]="170" />
      </rl-card>
    `,
  }),
});

export const Window = meta.story();
export const Outlined = meta.story({ args: { variant: 'outlined', title: '' } });
export const Filled = meta.story({ args: { variant: 'filled', title: '' } });
export const Elevated = meta.story({ args: { variant: 'elevated', title: '' } });
export const Modal = meta.story({ args: { variant: 'modal', title: '' } });
