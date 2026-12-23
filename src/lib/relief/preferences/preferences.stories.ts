import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefRadioGroup } from '../radio/radio-group';
import { ReliefSlider } from '../slider/slider';
import { ReliefSwitch } from '../switch/switch';
import { ReliefText } from '../text/text';
import { ReliefTextField } from '../text-field/text-field';
import { ReliefPreferences } from './preferences';
import { ReliefPreferencesPane } from './preferences-pane/preferences-pane';

const meta = preview.meta({
  component: ReliefPreferences,
  decorators: [
    moduleMetadata({
      imports: [
        ReliefPreferences,
        ReliefPreferencesPane,
        ReliefSwitch,
        ReliefSlider,
        ReliefRadioGroup,
        ReliefTextField,
        ReliefText,
      ],
    }),
  ],
  args: { label: 'System Settings', pane: '', searchable: true, sidebarWidth: 120 },
  render: (args) => ({
    props: {
      ...args,
      tones: [
        { value: 'deep', label: 'Deep' },
        { value: 'pale', label: 'Pale' },
        { value: 'night', label: 'Night' },
      ],
    },
    template: `
      <rl-preferences [label]="label" [(pane)]="pane" [searchable]="searchable" [sidebarWidth]="sidebarWidth">
        <section rl-preferences-pane="general" label="General" icon="sliders" [keywords]="['name', 'clock']">
          <rl-text-field label="Computer name" value="Relief" />
          <label rl-switch label="Show the clock" [checked]="true"></label>
          <label rl-switch label="Start at sign in"></label>
        </section>
        <section rl-preferences-pane="appearance" label="Appearance" icon="sun" [keywords]="['tone', 'dark', 'theme']">
          <rl-radio-group label="Tone" [options]="tones" value="deep" />
        </section>
        <section rl-preferences-pane="network" label="Network" icon="wifi" [keywords]="['wireless', 'internet']">
          <label rl-switch label="Wireless" [checked]="true"></label>
          <rl-text text="Connected to Moonlight." secondary />
        </section>
        <section rl-preferences-pane="sound" label="Sound" icon="volume" [keywords]="['volume', 'alert']">
          <rl-slider label="Volume" [value]="60" unit="%" />
          <label rl-switch label="Play a sound on alerts" [checked]="true"></label>
        </section>
        <section rl-preferences-pane="users" label="Users" icon="user" [keywords]="['password', 'login']">
          <rl-text text="Ada Lovelace, administrator." />
          <rl-text text="Charles Babbage." />
        </section>
      </rl-preferences>`,
  }),
});

/** The first pane is shown; the arrow keys move down the sidebar and show each pane. */
export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    const general = canvas.getByRole('tab', { name: 'General' });
    await expect(general).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'General' })).toBeVisible();
    general.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const network = canvas.getByRole('tab', { name: 'Network' });
    await waitFor(() => expect(network).toHaveFocus());
    await expect(network).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'Network' })).toBeVisible();
    await expect(canvas.queryByRole('tabpanel', { name: 'General' })).toBeNull();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(canvas.getByRole('tab', { name: 'Users' })).toHaveFocus());
  },
});

/** The search narrows the sidebar by name and keywords; Enter opens the first match. */
export const Search = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Search settings'), 'volume');
    await waitFor(() => expect(canvas.getAllByRole('tab')).toHaveLength(1));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('tab', { name: 'Sound' })).toHaveFocus());
    await expect(canvas.getByRole('tabpanel', { name: 'Sound' })).toBeVisible();
  },
});

/** With less room than the panes need, the sidebar scrolls and the search stays where it is. */
export const Short = meta.story({
  render: (args) => ({
    props: {
      ...args,
      names: [
        'Network',
        'Bluetooth',
        'Displays',
        'Sound',
        'Power',
        'Keyboard',
        'Mouse',
        'Printers',
        'Users',
        'About',
      ],
    },
    template: `
      <rl-preferences style="height: calc(var(--rl-u) * 120)" [label]="label" [sidebarWidth]="sidebarWidth">
        @for (name of names; track name) {
          <section [rl-preferences-pane]="name" [label]="name"><rl-text [text]="name + ' is up to you.'" /></section>
        }
      </rl-preferences>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const sidebar = canvas.getByRole('tablist').closest('.viewport')!;
    await waitFor(() => expect(sidebar).toHaveAttribute('tabindex', '0'));
    canvas.getByRole('tab', { name: 'Network' }).focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(canvas.getByRole('tab', { name: 'About' })).toHaveFocus());
    await waitFor(() => expect(sidebar.scrollTop).toBeGreaterThan(0));
  },
});

/** Opened on a given pane, without the search field. */
export const OnAPane = meta.story({
  args: { pane: 'appearance', searchable: false },
});
