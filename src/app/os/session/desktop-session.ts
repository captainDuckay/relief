import {
  Injectable,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { FileDialogMode, LockScreenUser, WindowPlacement } from '../../../lib/relief';
import { DEFAULT_WINDOWS } from '../apps/constants';
import {
  appsOnDesk,
  frontApp,
  openPrograms,
  switcherApps,
  withClosed,
  withMinimized,
  withOpened,
  withPrograms,
  withRaised,
} from '../apps/functions';
import { WindowState } from '../apps/models';
import { WindowId } from '../apps/types';
import { Accounts, Programs, SessionLock } from '../machine/machine';
import { firstName } from './functions';
import { FocusRequest, PlaceRequest } from './models';

@Injectable()
export class DesktopSession {
  readonly #programs = inject(Programs);
  readonly #accounts = inject(Accounts);
  readonly #lock = inject(SessionLock);
  readonly users = this.#accounts.users;

  readonly #user = signal<LockScreenUser | null>(null);
  readonly #arranged = signal(DEFAULT_WINDOWS);
  readonly #focusRequest = signal<FocusRequest | null>(null);
  readonly #placeRequest = signal<PlaceRequest | null>(null);

  readonly user = this.#user.asReadonly();
  readonly userFirstName = computed(() => firstName(this.#user()?.name ?? ''));
  /** Nobody is signed in, or whoever is has left; the computer may have locked it by itself. */
  readonly locked = computed(() => !this.#user() || this.#lock.locked());
  /** Who the lock screen asks for a password: whoever left, each time it locks. */
  readonly chosenUser = linkedSignal(() => (this.locked() ? (this.#user()?.id ?? '') : ''));

  readonly openPrograms = computed(() =>
    openPrograms(this.#programs.installed(), this.#programs.windows()),
  );
  /** The windows as they were last arranged, with what programs have opened and closed since. */
  readonly windows = computed(() =>
    withPrograms(
      this.#arranged(),
      this.openPrograms().map(({ id }) => id),
    ),
  );
  readonly onDesk = computed(() => appsOnDesk(this.windows()));
  readonly programsOnDesk = computed(() =>
    this.openPrograms().filter(({ id }) => !this.windows().minimized.includes(id)),
  );
  readonly front = computed(() => frontApp(this.windows()));
  readonly switcherApps = computed(() => switcherApps(this.windows(), this.openPrograms()));
  readonly focusRequest = this.#focusRequest.asReadonly();
  readonly placeRequest = this.#placeRequest.asReadonly();

  readonly fileDialogOpen = signal(false);
  readonly fileDialogMode = signal<FileDialogMode>('open');
  readonly emptyTrashAlert = signal(false);
  readonly shortcutHelp = signal(false);
  readonly applications = signal(false);
  readonly allWindows = signal(false);
  readonly powerDialog = signal(false);

  /** The windows the person has chosen to wait for. */
  readonly #waitedFor = signal<readonly WindowId[]>([]);
  /** A program that does not answer, until the person waits for it or it is stopped. */
  readonly stuck = computed(
    () =>
      this.openPrograms().find(
        ({ id, window }) => window.stuck && !this.#waitedFor().includes(id),
      ) ?? null,
  );
  /** Answering again, a window can get stuck anew. */
  readonly #forgetsWaiting = effect(() => {
    const stuck = this.openPrograms().filter(({ window }) => window.stuck);
    this.#waitedFor.update((ids) =>
      ids.every((id) => stuck.some((open) => open.id === id))
        ? ids
        : ids.filter((id) => stuck.some((open) => open.id === id)),
    );
  });

  /** Here and not in the window, which is not there while it is minimized. */
  readonly #comesToFront = effect(() => {
    const ask = this.#programs.asked();
    if (ask?.wish !== 'front') return;
    const asking = untracked(this.openPrograms).find(({ window }) => window.id === ask.window);
    if (asking) untracked(() => this.open(asking.id));
  });

  constructor() {
    const start = this.#accounts.signsInAtStart();
    const user = this.users().find(({ id }) => id === start);
    if (user) this.signIn(user);
  }

  waitFor(id: WindowId): void {
    this.#waitedFor.update((ids) => [...ids, id]);
  }

  stop(id: WindowId): void {
    const shown = this.openPrograms().find((program) => program.id === id);
    if (shown) this.#programs.stop(shown.window.id);
  }

  isOpen(id: WindowId): boolean {
    return this.windows().order.includes(id);
  }

  open(id: WindowId): void {
    this.#arrange((state) => withOpened(state, id));
    this.#focusRequest.set({ app: id });
  }

  /** A program decides for itself when its window goes, so its is only asked to. */
  close(id: WindowId): void {
    const shown = this.openPrograms().find((program) => program.id === id);
    if (shown) return this.#programs.close(shown.window.id);
    this.#arrange((state) => withClosed(state, id));
    const next = this.front();
    if (next) this.#focusRequest.set({ app: next });
  }

  minimize(id: WindowId): void {
    this.#arrange((state) => withMinimized(state, id));
  }

  raise(id: WindowId): void {
    this.#arrange((state) => withRaised(state, id));
  }

  place(app: WindowId, placement: WindowPlacement): void {
    this.#placeRequest.set({ app, placement });
  }

  /** The window asked for has been put in its place. */
  placed(): void {
    this.#placeRequest.set(null);
  }

  showFileDialog(mode: FileDialogMode): void {
    this.fileDialogMode.set(mode);
    this.fileDialogOpen.set(true);
  }

  signIn(user: LockScreenUser): void {
    this.#user.set(user);
    this.#lock.locked.set(false);
  }

  lock(): void {
    this.#lock.locked.set(true);
  }

  logOut(): void {
    this.#user.set(null);
    for (const { window } of this.openPrograms()) this.#programs.close(window.id);
    this.#arranged.set(DEFAULT_WINDOWS);
    this.fileDialogOpen.set(false);
    this.emptyTrashAlert.set(false);
    this.shortcutHelp.set(false);
    this.applications.set(false);
    this.allWindows.set(false);
    this.powerDialog.set(false);
    this.#lock.locked.set(true);
  }

  #arrange(change: (state: WindowState) => WindowState): void {
    this.#arranged.set(change(this.windows()));
  }
}
