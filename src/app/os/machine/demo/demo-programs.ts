import { Injectable, computed, inject, signal } from '@angular/core';
import { ProgramRules, Programs } from '../machine';
import { Program, ProgramWindow, WindowAsk } from '../models';
import { WindowWish } from '../types';
import { DEMO_PROGRAMS } from './constants';
import { DemoProgramNotifications } from './demo-program-notifications';
import { DemoRequests } from './demo-requests';

const STUCK_MS = 15_000;
const SIZE = { width: 620, height: 380, minWidth: 420, minHeight: 240 } as const;

@Injectable()
export class DemoPrograms extends Programs {
  readonly #requests = inject(DemoRequests);
  readonly #notifications = inject(DemoProgramNotifications);
  readonly #rules = inject(ProgramRules);
  readonly #windows = signal<readonly ProgramWindow[]>([]);
  readonly #asked = signal<WindowAsk | null>(null);
  readonly #focused = signal<number | null>(null);
  #opened = 0;

  readonly installed = signal(DEMO_PROGRAMS).asReadonly();
  readonly windows = this.#windows.asReadonly();
  readonly asked = this.#asked.asReadonly();
  readonly focused = this.#focused.asReadonly();
  readonly choices = computed(() =>
    this.#windows().map(({ id, program, title }) => {
      const { name, icon, picture } = DEMO_PROGRAMS.find((known) => known.id === program)!;
      return { id: String(id), label: name, supporting: title, icon, picture };
    }),
  );

  launch(program: string): void {
    const known = DEMO_PROGRAMS.find(({ id }) => id === program);
    if (!known) return;
    const window = {
      ...SIZE,
      id: ++this.#opened,
      program,
      title: known.name,
      fullscreen: false,
      attention: false,
      ownBar: program === 'music',
    };
    this.#windows.update((windows) => [...windows, window]);
  }

  close(window: number): void {
    this.#windows.update((windows) => windows.filter(({ id }) => id !== window));
    this.unsaved.update((windows) => windows.filter((id) => id !== window));
    if (this.sharing()?.window === window) this.sharing.set(null);
  }

  stop(window: number): void {
    this.close(window);
  }

  ask(window: number, wish: WindowWish): void {
    this.#asked.set({ window, wish });
  }

  /** Stops answering, and comes to its senses after a while. */
  async getStuck(window: number): Promise<void> {
    this.#change(window, { stuck: true });
    await new Promise((done) => setTimeout(done, STUCK_MS));
    this.#change(window, { stuck: false });
  }

  focus(window: number | null): void {
    this.#focused.set(window);
    if (window !== null) this.#change(window, { attention: false });
  }

  resize(): void {}

  setFullscreen(window: number, fullscreen: boolean): void {
    this.#change(window, { fullscreen });
  }

  /** What a video call does: ask which part of the screen the others may see. */
  async shareScreen(window: number): Promise<void> {
    const made = await this.#requests.askChoice({
      title: 'Share your screen?',
      message: 'Web wants to show others what is on it.',
      confirmLabel: 'Share',
      choices: [
        { id: 'all', label: 'Whole screen', icon: 'picture' },
        ...this.choices().filter(({ id }) => id !== String(window)),
      ],
    });
    if (!made) return;
    this.sharing.set({ window, what: made.choice.label });
    this.#notifications.post(
      {
        title: 'Web is sharing',
        body: `The others see ${made.choice.label}.`,
        picture: DEMO_PROGRAMS[0].picture,
      },
      () => this.ask(window, 'front'),
    );
  }

  /** What is shown to others, and from which window. */
  readonly sharing = signal<{ window: number; what: string } | null>(null);
  /** Windows with something in them that is not saved. */
  readonly unsaved = signal<readonly number[]>([]);

  /** The programs that see through the camera now. */
  readonly filming = signal<readonly number[]>([]);
  /** The last file a program was given, by window. */
  readonly files = signal<Readonly<Record<number, string>>>({});

  /** Allowed before, a program does not have to ask again. */
  async useCamera(window: number): Promise<void> {
    const program = this.#programOf(window);
    const rule = this.#rules.rules().find((known) => known.program.id === program.id);
    const allowed = rule?.permissions.some(({ use, allowed }) => use === 'camera' && allowed);
    if (!allowed) {
      const reason = 'The others in the meeting see you.';
      const answer = await this.#requests.askPermission({ program, use: 'camera', reason });
      if (answer === 'deny') return;
      if (answer === 'allow') this.#rules.allow(program.id, 'camera', true);
    }
    this.filming.update((windows) => [...windows, window]);
  }

  stopCamera(window: number): void {
    this.filming.update((windows) => windows.filter((id) => id !== window));
  }

  async print(window: number): Promise<void> {
    const document = this.files()[window] ?? 'Minutes';
    const job = await this.#requests.askPrint({ document, pages: 6 });
    if (!job) return;
    this.#notifications.post({
      title: 'Printing',
      body: `${document}, ${job.pages.length === 1 ? '1 page' : `${job.pages.length} pages`}.`,
      picture: this.#programOf(window).picture,
    });
  }

  async openFile(window: number): Promise<void> {
    const chosen = await this.#requests.askFile({
      mode: 'open',
      several: true,
      filters: [
        { id: 'text', label: 'Text', patterns: ['*.txt', '*.odt'] },
        { id: 'pictures', label: 'Pictures', patterns: ['*.pict', '*.png'] },
        { id: 'all', label: 'All files', patterns: ['*'] },
      ],
    });
    if (!chosen) return;
    const [{ name }, ...others] = chosen.files;
    this.#showFile(window, others.length ? `${name} and ${others.length} more` : name);
  }

  async saveFile(window: number): Promise<void> {
    const name = this.files()[window] ?? 'Minutes.odt';
    const chosen = await this.#requests.askFile({ mode: 'save', name });
    if (!chosen) return;
    this.#showFile(window, chosen.files[0].name);
    this.unsaved.update((windows) => windows.filter((id) => id !== window));
  }

  /** Where the pictures are. */
  async chooseFolder(window: number): Promise<void> {
    const chosen = await this.#requests.askFile({ mode: 'folder', title: 'Show Pictures From' });
    if (chosen) this.#showFile(window, chosen.files[0].path);
  }

  write(window: number): void {
    this.unsaved.update((windows) => (windows.includes(window) ? windows : [...windows, window]));
  }

  /** Brings its window to the front, or starts it. */
  bringToFront(program: string): void {
    const open = this.#windows().find((window) => window.program === program);
    if (open) this.ask(open.id, 'front');
    else this.launch(program);
  }

  #showFile(window: number, name: string): void {
    this.files.update((files) => ({ ...files, [window]: name }));
    this.#change(window, { title: name });
  }

  #programOf(window: number): Program {
    const open = this.#windows().find(({ id }) => id === window);
    return DEMO_PROGRAMS.find(({ id }) => id === open?.program) ?? DEMO_PROGRAMS[0];
  }

  askForAttention(window: number): void {
    this.#change(window, { attention: true });
  }

  #change(window: number, change: Partial<ProgramWindow>): void {
    this.#windows.update((windows) =>
      windows.map((open) => (open.id === window ? { ...open, ...change } : open)),
    );
  }
}
