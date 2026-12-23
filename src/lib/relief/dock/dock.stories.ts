import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { PROGRAM_PICTURES } from '../../../stories/program-pictures';
import { ReliefSurface } from '../surface/surface';
import { ReliefText } from '../text/text';
import { ReliefDock } from './dock';

const onLaunched = fn();

const shownName = (item: HTMLElement): HTMLElement => {
  const name = item.querySelector<HTMLElement>('.name .plane');
  if (!name) throw new Error('The item shows no name');
  return name;
};

const meta = preview.meta({
  beforeEach: () => {
    onLaunched.mockClear();
  },
  title: 'Dock',
  component: ReliefDock,
  decorators: [moduleMetadata({ imports: [ReliefDock, ReliefSurface, ReliefText] })],
  render: () => ({
    props: {
      onLaunched,
      items: [
        { id: 'hd', label: 'Relief HD', icon: 'disk', running: true },
        { id: 'mail', label: 'Mail', icon: 'mail' },
        { id: 'paint', label: 'Paint', icon: 'paint', running: true },
        { id: 'calc', label: 'Calculator', icon: 'calculator' },
        { id: 'clock', label: 'Alarm Clock', icon: 'clock' },
        { id: 'trash', label: 'Trash', icon: 'trash-full' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 30) calc(var(--rl-u) * 10) calc(var(--rl-u) * 10); display: flex; justify-content: center">
        <rl-dock [items]="items" (launched)="onLaunched($event.id)" />
      </div>`,
  }),
});

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Mail' }));
    await expect(onLaunched).toHaveBeenCalledWith('mail');
    canvas.getByRole('button', { name: 'Mail' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Paint, running' })).toHaveFocus();
  },
});

/** Programs from the machine keep their own icons; Relief draws the shelf, the dot and the name. */
export const Programs = meta.story({
  render: () => ({
    props: {
      onLaunched,
      items: [
        { id: 'hd', label: 'Relief HD', icon: 'disk', running: true },
        { id: 'web', label: 'Web', icon: 'app', picture: PROGRAM_PICTURES.browser, running: true },
        {
          id: 'music',
          label: 'Music',
          icon: 'app',
          picture: PROGRAM_PICTURES.music,
          running: true,
          attention: true,
        },
        { id: 'photos', label: 'Photos', icon: 'app', picture: PROGRAM_PICTURES.photos },
        { id: 'lost', label: 'No picture', icon: 'app', picture: 'data:image/png;base64,AAAA' },
        { id: 'trash', label: 'Trash', icon: 'trash' },
      ],
    },
    template: `
      <div style="padding: calc(var(--rl-u) * 30) calc(var(--rl-u) * 10) calc(var(--rl-u) * 10); display: flex; justify-content: center">
        <rl-dock [items]="items" (launched)="onLaunched($event.id)" />
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const music = canvas.getByRole('button', { name: 'Music, running, asks for attention' });
    await userEvent.click(music);
    await expect(onLaunched).toHaveBeenCalledWith('music');
    const lost = canvas.getByRole('button', { name: 'No picture' });
    await waitFor(() => expect(lost.querySelectorAll('rl-tiles')).toHaveLength(2));
  },
});

/** The last item lifted: the tightest fit against the pill's rim and rounded end. */
export const LiftedAtEnd = meta.story({
  play: async ({ canvas, userEvent }) => {
    const trash = canvas.getByRole('button', { name: 'Trash' });
    await userEvent.hover(trash);
    await expect(trash).toHaveClass('lifted');
  },
});

/** A name over other text: it is on paper of its own, so only the name can be read there. */
export const NameOverText = meta.story({
  render: () => ({
    props: {
      items: [
        { id: 'hd', label: 'Relief HD', icon: 'disk', running: true },
        { id: 'mail', label: 'Mail', icon: 'mail' },
        { id: 'clock', label: 'Alarm Clock', icon: 'clock' },
      ],
    },
    template: `
      <div style="width: calc(var(--rl-u) * 180); margin: 0 auto">
        <rl-surface tone="pale" style="padding: calc(var(--rl-u) * 5)">
          <rl-text text="A window or any other text that happens to be behind the dock, line after line, right down to its rim and under it." fill />
        </rl-surface>
        <div style="display: flex; justify-content: center; margin-top: calc(var(--rl-u) * -10)">
          <rl-dock [items]="items" />
        </div>
      </div>`,
  }),
  play: async ({ canvas, userEvent }) => {
    const dock = canvas.getByRole('toolbar', { name: 'Dock' });
    const resting = dock.getBoundingClientRect();
    const mail = canvas.getByRole('button', { name: 'Mail' });
    const disk = canvas.getByRole('button', { name: 'Relief HD, running' });

    mail.focus();
    await waitFor(() => expect(shownName(mail).offsetWidth).toBeGreaterThan(0));

    await userEvent.hover(disk);
    await waitFor(() => expect(shownName(disk).offsetWidth).toBeGreaterThan(0));
    const name = shownName(disk);

    const paper = getComputedStyle(name, '::before');
    await expect(paper.backgroundImage).toContain('gradient');
    await expect(parseFloat(paper.width)).toBeCloseTo(name.offsetWidth, 0);
    const { left, top, width, height } = name.getBoundingClientRect();
    const behind = document.elementFromPoint(left + width / 2, top + height / 2);
    await expect(disk).not.toContainElement(behind as HTMLElement);
    await expect(dock.getBoundingClientRect()).toEqual(resting);
  },
});
