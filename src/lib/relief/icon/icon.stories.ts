import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ICON_NAMES } from '../core/icons';
import { ReliefText } from '../text/text';
import { ReliefIcon } from './icon';

const meta = preview.meta({
  title: 'Icon',
  component: ReliefIcon,
  decorators: [moduleMetadata({ imports: [ReliefIcon, ReliefText] })],
  args: { name: 'heart', label: '', magnify: 1 },
  argTypes: { name: { control: 'select', options: ICON_NAMES } },
});

export const Single = meta.story();
export const Magnified = meta.story({ args: { name: 'star', magnify: 4 } });
export const Gallery = meta.story({
  render: () => ({
    props: { names: ICON_NAMES },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, calc(var(--rl-u) * 56)); gap: calc(var(--rl-u) * 8)">
        @for (name of names; track name) {
          <div style="display: flex; flex-direction: column; align-items: center; gap: calc(var(--rl-u) * 3)">
            <rl-icon [name]="name" [magnify]="2" />
            <rl-text [text]="name" />
          </div>
        }
      </div>
    `,
  }),
});
