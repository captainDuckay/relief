import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefButton } from '../button/button';
import { ReliefCheckbox } from '../checkbox/checkbox';
import { ReliefListItem } from '../list/list-item';
import { ReliefSlider } from '../slider/slider';
import { ReliefText } from '../text/text';
import { ReliefSheet } from './sheet';

const meta = preview.meta({
  title: 'Sheet',
  component: ReliefSheet,
  decorators: [
    moduleMetadata({
      imports: [
        ReliefSheet,
        ReliefButton,
        ReliefListItem,
        ReliefCheckbox,
        ReliefSlider,
        ReliefText,
      ],
    }),
  ],
  parameters: { reliefBare: true },
});

export const Bottom = meta.story({
  render: () => ({
    props: { open: false },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="filled" icon="folder" label="Share" (click)="open = true"></button>
      </div>
      <dialog rl-sheet title="Share plane" [(open)]="open" [width]="240">
        <div>
          <button rl-list-item icon="user" headline="Grace" supporting="Last shared yesterday" (click)="open = false"></button>
          <button rl-list-item icon="user" headline="Ada" supporting="Pale planes only" (click)="open = false"></button>
          <button rl-list-item icon="document" headline="Copy as bitmap" trailing="chevron" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Share' }));
    const sheet = canvas.getByRole('dialog', { name: 'Share plane' });
    await expect(sheet).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Close Share plane' }));
    await waitFor(() => expect(sheet).not.toBeVisible());
  },
});

export const Side = meta.story({
  render: () => ({
    props: { open: false, zoom: 4 },
    template: `
      <div style="padding: calc(var(--rl-u) * 12)">
        <button rl-button variant="tonal" icon="sliders" label="Filters" (click)="open = true"></button>
      </div>
      <dialog rl-sheet side="end" title="Filters" [(open)]="open" [width]="170">
        <label rl-checkbox label="Pale planes" [checked]="true"></label>
        <label rl-checkbox label="Night planes"></label>
        <label rl-checkbox label="With shadows" [checked]="true"></label>
        <rl-text text="Pitch" />
        <rl-slider label="Pitch" [min]="2" [max]="8" [(value)]="zoom" [length]="130" />
        <div rl-sheet-actions>
          <button rl-button variant="text" label="Reset" (click)="open = false"></button>
          <button rl-button variant="filled" label="Apply" (click)="open = false"></button>
        </div>
      </dialog>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Filters' }));
    const sheet = canvas.getByRole('dialog', { name: 'Filters' });
    await expect(sheet).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(sheet).not.toBeVisible());
  },
});
