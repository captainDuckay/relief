import { componentWrapperDecorator, definePreview, moduleMetadata } from '@storybook/angular-vite';
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import type { ArgTypesEnhancer, InputType } from 'storybook/internal/types';
import { StoryPlane } from '../src/stories/story-plane';
import { reliefTheme } from './relief-theme';

/** Protected members are `_`-prefixed; they are component internals, not API. */
const protectedMember = /^_/;

/** The docgen sections a consumer binds in a template; properties and methods are not args. */
const BINDABLE_SECTIONS: ReadonlySet<unknown> = new Set(['inputs', 'outputs']);

const isPublicArg = (name: string, argType: InputType): boolean =>
  !protectedMember.test(name) &&
  (argType.table?.category === undefined || BINDABLE_SECTIONS.has(argType.table.category));

/**
 * Keeps the args tables and controls to a component's inputs and outputs. It
 * runs in the second pass, after the framework's docgen has added every member.
 */
const publicArgsOnly: ArgTypesEnhancer = Object.assign(
  ({ argTypes }: Parameters<ArgTypesEnhancer>[0]) =>
    Object.fromEntries(
      Object.entries(argTypes).filter(([name, argType]) => isPublicArg(name, argType)),
    ),
  { secondPass: true },
);

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  tags: ['autodocs'],
  argTypesEnhancers: [publicArgsOnly],
  globalTypes: {
    hue: {
      description: 'Hue of the plane',
      toolbar: {
        title: 'Hue',
        icon: 'paintbrush',
        items: [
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
        dynamicTitle: true,
      },
    },
    tone: {
      description: 'Lightness of the plane',
      toolbar: {
        title: 'Tone',
        icon: 'contrast',
        items: ['deep', 'pale', 'night'],
        dynamicTitle: true,
      },
    },
    contrast: {
      description: 'How dark tiles are on the plane',
      toolbar: {
        title: 'Contrast',
        icon: 'eye',
        items: ['ambient', 'standard', 'high'],
        dynamicTitle: true,
      },
    },
    pitch: {
      description: 'CSS pixels per tile',
      toolbar: {
        title: 'Pitch',
        icon: 'grid',
        items: [
          { value: '2', title: 'Pitch 2 · dense' },
          { value: '3', title: 'Pitch 3 · standard' },
          { value: '4', title: 'Pitch 4 · large' },
          { value: '6', title: 'Pitch 6 · display' },
          { value: '10', title: 'Pitch 10 · monument' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { hue: 'violet', tone: 'deep', contrast: 'standard', pitch: '3' },
  decorators: [
    moduleMetadata({ imports: [StoryPlane] }),
    componentWrapperDecorator(StoryPlane, ({ globals, parameters }) => ({
      sbHue: globals['hue'],
      sbTone: globals['tone'],
      sbContrast: globals['contrast'],
      sbPitch: Number(parameters['reliefPitch'] ?? globals['pitch']),
      sbBare: !!parameters['reliefBare'],
    })),
  ],
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      theme: reliefTheme,
    },
    options: {
      storySort: {
        order: [
          'Brand',
          [
            'Introduction',
            'Principles',
            'Colour',
            'Grid and scale',
            'Typography',
            'Iconography',
            'Motion',
            'Depth',
            'Voice',
            'Engineering notes',
          ],
          'Pages',
          'Components',
          ['Surface', 'Text', 'Icon', '*'],
        ],
      },
    },
  },
});
