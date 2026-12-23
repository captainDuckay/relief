import { Injectable, computed, inject, signal } from '@angular/core';
import { DisplayPlace, LockScreenUser } from '../../../../lib/relief';
import {
  Accounts,
  ComputerClock,
  Displays,
  InputDevices,
  Openers,
  Power,
  Printers,
  Sound,
} from '../machine';
import { displaySize } from '../functions';
import { Battery, Blocker, DisplayMode, NewPerson, NightColours, Program } from '../models';
import { DEMO_DISPLAYS, DEMO_DISPLAY_SETTINGS, DEMO_PROGRAMS, DEMO_USERS } from './constants';
import { DemoPrograms } from './demo-programs';
import { DemoRequests } from './demo-requests';
import { DemoTyping } from './demo-typing';
import { besideEachOther, resizedPlaces } from './functions';
import { DemoUser } from './models';

@Injectable()
export class DemoSound extends Sound {
  readonly volume = signal(60);
  readonly muted = signal(false);
  readonly microphone = signal(70);
  readonly outputs = signal([
    { id: 'speakers', name: 'Speakers' },
    { id: 'screen', name: 'Desk screen' },
  ]).asReadonly();
  readonly inputs = signal([{ id: 'built-in', name: 'Built in' }]).asReadonly();
  readonly output = signal('speakers');
  readonly input = signal('built-in');
}

@Injectable()
export class DemoDisplays extends Displays {
  readonly brightness = signal(100);
  readonly places = signal<readonly DisplayPlace[]>(DEMO_DISPLAYS);

  readonly #settings = signal(DEMO_DISPLAY_SETTINGS);
  readonly settings = this.#settings.asReadonly();
  readonly canWarm = signal(false).asReadonly();
  readonly nightColours = signal<NightColours>({ when: 'never', warmth: 50 });

  change(display: string, mode: Partial<DisplayMode>): void {
    this.#settings.update((all) =>
      all.map((one) => (one.id === display ? { ...one, mode: { ...one.mode, ...mode } } : one)),
    );
    const changed = this.#settings().find(({ id }) => id === display);
    if (!changed) return;
    this.places.update((places) =>
      besideEachOther(resizedPlaces(places, display, displaySize(changed.mode))),
    );
  }
}

@Injectable()
export class DemoPower extends Power {
  /** A program that fills the screen shows a film, as far as the demo knows. */
  readonly #programs = inject(DemoPrograms);

  readonly battery = signal<Battery>({
    level: 80,
    charging: false,
    minutesLeft: 305,
  }).asReadonly();
  readonly keepsAwake = computed<readonly Blocker[]>(() =>
    this.#programs
      .windows()
      .filter(({ fullscreen }) => fullscreen)
      .map(({ title }) => ({ name: title, reason: 'It fills the screen.' })),
  );
  readonly screenOff = signal(false);
  readonly darkAfter = signal(10);
  readonly saving = signal(false);
  readonly blockers = computed<readonly Blocker[]>(() =>
    this.#programs
      .windows()
      .filter(({ id }) => this.#programs.unsaved().includes(id))
      .map(({ id }) => ({
        name: 'Writer',
        reason: `${this.#programs.files()[id] ?? 'Minutes'} is not saved.`,
      })),
  );
  readonly canSleep = signal(true).asReadonly();
  sleep(): void {}
  restart(): void {}
  shutDown(): void {}
}

@Injectable()
export class DemoAccounts extends Accounts {
  readonly #requests = inject(DemoRequests);
  readonly #people = signal<readonly DemoUser[]>(DEMO_USERS);
  readonly #signsInAtStart = signal('');

  readonly signsInAtStart = this.#signsInAtStart.asReadonly();
  readonly users = computed<readonly LockScreenUser[]>(() =>
    this.#people().map(({ id, name, avatar, hint }) => ({ id, name, avatar, hint })),
  );

  async verify({ id }: LockScreenUser, password: string): Promise<boolean> {
    return this.#accepts(id, password);
  }

  async add({ name, password }: NewPerson): Promise<boolean> {
    const allowed = await this.#requests.askPassword({
      title: `Add ${name}?`,
      message: 'Type your password to let someone else use this computer.',
      confirmLabel: 'Add',
    });
    if (!allowed) return false;
    const id = `person-${this.#people().length}-${name.toLowerCase()}`;
    this.#people.update((people) => [...people, { id, name, secret: password, hint: '' }]);
    return true;
  }

  async remove(user: string): Promise<boolean> {
    const person = this.#people().find(({ id }) => id === user);
    if (!person) return false;
    const allowed = await this.#requests.askPassword({
      title: `Remove ${person.name}?`,
      message: 'Their files go too. Type your password to go on.',
      confirmLabel: 'Remove',
    });
    if (!allowed) return false;
    this.#people.update((people) => people.filter(({ id }) => id !== user));
    if (this.#signsInAtStart() === user) this.#signsInAtStart.set('');
    return true;
  }

  async signInAtStart(user: string): Promise<boolean> {
    const allowed =
      !user ||
      (await this.#requests.askPassword({
        title: 'Start without a password?',
        message: 'Anyone who starts this computer can then see your files.',
        confirmLabel: 'Allow',
      }));
    if (allowed) this.#signsInAtStart.set(user);
    return allowed;
  }

  async changePassword(user: string, current: string, next: string): Promise<boolean> {
    if (!this.#accepts(user, current)) return false;
    this.#people.update((people) =>
      people.map((person) =>
        person.id === user ? { ...person, secret: next, hint: 'The one you chose.' } : person,
      ),
    );
    return true;
  }

  #accepts(user: string, password: string): boolean {
    const secret = this.#people().find(({ id }) => id === user)?.secret;
    return secret === '' || secret === password;
  }
}

@Injectable()
export class DemoInputDevices extends InputDevices {
  readonly layouts = signal([
    { id: 'dk', name: 'Danish', short: 'DA' },
    { id: 'gb', name: 'English, UK', short: 'UK' },
    { id: 'us', name: 'English, US', short: 'US' },
    { id: 'jp', name: 'Japanese', short: 'JA' },
  ]).asReadonly();
  readonly layout = signal('dk');
  readonly #typing = inject(DemoTyping);
  readonly repeatSpeed = signal(60);
  readonly pointerSpeed = signal(50);
  readonly hasTouchpad = signal(true).asReadonly();
  readonly tapToClick = signal(true);
  readonly naturalScrolling = signal(true);

  type(key: string): void {
    this.#typing.type(key);
  }
}

@Injectable()
export class DemoPrinters extends Printers {
  readonly printers = signal([
    { id: 'hall', name: 'Hallway', status: 'Ready' },
    { id: 'studio', name: 'Studio', status: 'Out of paper' },
  ]).asReadonly();
  readonly preferred = signal('hall');
}

@Injectable()
export class DemoClock extends ComputerClock {
  readonly timeZones = signal([
    'Europe/Copenhagen',
    'Europe/London',
    'America/New_York',
    'Asia/Tokyo',
  ]).asReadonly();
  readonly timeZone = signal('Europe/Copenhagen');
  readonly automatic = signal(true);
}

const programs = (...ids: string[]): Program[] =>
  DEMO_PROGRAMS.filter(({ id }) => ids.includes(id));

@Injectable()
export class DemoOpeners extends Openers {
  readonly #chosen = signal<Readonly<Record<string, string>>>({
    web: 'browser',
    documents: 'writer',
    music: 'music',
    pictures: 'photos',
  });

  readonly kinds = computed(() =>
    [
      { id: 'web', label: 'Web pages', programs: programs('browser') },
      { id: 'documents', label: 'Documents', programs: programs('writer', 'browser') },
      { id: 'music', label: 'Music', programs: programs('music', 'browser') },
      { id: 'pictures', label: 'Pictures', programs: programs('photos', 'browser') },
    ].map((kind) => ({ ...kind, chosen: this.#chosen()[kind.id] })),
  );

  choose(kind: string, program: string): void {
    this.#chosen.update((chosen) => ({ ...chosen, [kind]: program }));
  }
}
