import { Injectable, computed, inject, signal } from '@angular/core';
import { withState } from '../functions';
import { Network } from '../machine';
import { DEMO_NETWORKS, DEMO_VPNS } from './constants';
import { DemoPrograms } from './demo-programs';
import { DemoRequests } from './demo-requests';
import { aMoment } from './functions';

@Injectable()
export class DemoNetwork extends Network {
  readonly #requests = inject(DemoRequests);
  readonly #programs = inject(DemoPrograms);
  readonly #networks = signal(DEMO_NETWORKS);
  /** Networks the person has signed in to on their page. */
  readonly #welcome = signal<readonly string[]>([]);

  readonly #vpns = signal(DEMO_VPNS);

  readonly vpns = this.#vpns.asReadonly();
  readonly wired = signal(false).asReadonly();
  readonly wireless = signal(true);
  readonly networks = computed(() => (this.wireless() ? this.#networks() : []));

  /** The one at the café has a page of its own. */
  readonly wantsSignIn = computed(() =>
    this.networks().some(
      ({ id, state }) => id === 'cafe' && state === 'connected' && !this.#welcome().includes(id),
    ),
  );

  async signIn(): Promise<void> {
    this.#programs.bringToFront('browser');
    await aMoment();
    this.#welcome.update((welcome) => [...welcome, 'cafe']);
  }

  async join(id: string): Promise<void> {
    const network = this.#networks().find((known) => known.id === id);
    if (!network) return;
    this.#networks.update((networks) => withState(networks, id, 'connecting'));
    const allowed =
      !network.secured ||
      (await this.#requests.askPassword({
        title: `Join ${network.name}?`,
        message: 'This network is protected with a password.',
        confirmLabel: 'Join',
        nameLabel: id === 'attic' ? 'User name' : undefined,
      }));
    if (allowed) await aMoment();
    this.#networks.update((networks) =>
      withState(networks, id, allowed ? 'connected' : 'disconnected', true),
    );
  }

  /** Any name is there: the demo has no radio to look with. */
  async joinHidden(name: string): Promise<void> {
    const id = `hidden-${name}`;
    const allowed = await this.#requests.askPassword({
      title: `Join ${name}?`,
      message: 'A network that hides its name is protected with a password.',
      confirmLabel: 'Join',
    });
    if (!allowed) return;
    const network = { id, name, strength: 55, secured: true, state: 'connecting' } as const;
    this.#networks.update((networks) => [...networks.filter((known) => known.id !== id), network]);
    await aMoment();
    this.#networks.update((networks) => withState(networks, id, 'connected', true));
  }

  async switchVpn(vpn: string, on: boolean): Promise<void> {
    this.#vpns.update((vpns) => withState(vpns, vpn, on ? 'connecting' : 'disconnected'));
    if (!on) return;
    await aMoment();
    this.#vpns.update((vpns) =>
      vpns.some(({ id, state }) => id === vpn && state === 'connecting')
        ? withState(vpns, vpn, 'connected')
        : vpns,
    );
  }

  leave(): void {
    this.#networks.update((networks) =>
      networks.map((network) => ({ ...network, state: 'disconnected' })),
    );
  }
}
