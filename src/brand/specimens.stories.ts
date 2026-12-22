import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../.storybook/preview';
import {
  ShadowDemo,
  DepthDemo,
  DoDont,
  IconGallery,
  MotionDemo,
  Palette,
  TierLadder,
  ToneGrid,
  TypeSpecimen,
} from './specimens';

/** Live specimens used by the brand guide pages. */
const meta = preview.meta({
  title: 'Specimens',
  decorators: [
    moduleMetadata({
      imports: [
        ShadowDemo,
        TierLadder,
        Palette,
        ToneGrid,
        TypeSpecimen,
        IconGallery,
        MotionDemo,
        DepthDemo,
        DoDont,
      ],
    }),
  ],
  tags: ['!autodocs'],
});

export const Tiers = meta.story({ render: () => ({ template: `<brand-tier-ladder />` }) });
export const Hues = meta.story({ render: () => ({ template: `<brand-palette />` }) });
export const TonesAndContrast = meta.story({ render: () => ({ template: `<brand-tone-grid />` }) });
export const Type = meta.story({ render: () => ({ template: `<brand-type-specimen />` }) });
export const Icons = meta.story({ render: () => ({ template: `<brand-icon-gallery />` }) });
export const Motion = meta.story({ render: () => ({ template: `<brand-motion />` }) });
export const Depth = meta.story({ render: () => ({ template: `<brand-depth />` }) });
export const Shadow = meta.story({ render: () => ({ template: `<brand-shadow />` }) });
export const DoAndDont = meta.story({
  render: () => ({ template: `<brand-do-dont />` }),
  // The "don't" examples are wrong on purpose: the faded button fails contrast by design.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
});
