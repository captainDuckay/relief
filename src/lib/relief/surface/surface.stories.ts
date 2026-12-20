import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefCard } from '../card/card';
import { ReliefText } from '../text/text';
import { ReliefSurface } from './surface';

const meta = preview.meta({
  title: 'Surface',
  component: ReliefSurface,
  decorators: [moduleMetadata({ imports: [ReliefSurface, ReliefText, ReliefButton, ReliefCard] })],
  parameters: { reliefBare: true },
  args: {
    hue: 'violet',
    tone: 'deep',
    contrast: 'standard',
    camera: 'flat',
    drift: false,
    spectrum: false,
  },
  argTypes: {
    hue: {
      control: 'select',
      options: [
        'violet',
        'indigo',
        'blue',
        'teal',
        'green',
        'olive',
        'amber',
        'orange',
        'red',
        'rose',
        'graphite',
      ],
    },
    tone: { control: 'inline-radio', options: ['deep', 'pale', 'night'] },
    contrast: { control: 'inline-radio', options: ['ambient', 'standard', 'high'] },
    camera: { control: 'inline-radio', options: ['flat', 'tilt-left', 'tilt-right'] },
  },
  render: (args) => ({
    props: args,
    template: `
      <rl-surface [hue]="hue" [tone]="tone" [contrast]="contrast" [camera]="camera" [drift]="drift" [spectrum]="spectrum" [pitch]="camera === 'flat' ? undefined : 7" style="height: 100vh">
        <div style="padding: calc(var(--rl-u) * 16); display: flex; flex-direction: column; gap: calc(var(--rl-u) * 8)">
          <rl-text text="A plane" />
          <rl-text text="One hue, one pitch, one depth. Every tile on it is a darker shade of its colour." [maxWidth]="200" />
          <div class="rl-row"><button rl-button variant="filled" label="Primary"></button><button rl-button label="Secondary"></button></div>
        </div>
      </rl-surface>
    `,
  }),
});

export const Deep = meta.story();
export const Pale = meta.story({ args: { tone: 'pale' } });
export const Night = meta.story({ args: { tone: 'night', hue: 'indigo' } });
export const Ambient = meta.story({ args: { contrast: 'ambient' } });
export const Tilted = meta.story({
  args: { camera: 'tilt-left', contrast: 'ambient', drift: true },
});
export const Spectrum = meta.story({ args: { spectrum: true } });
