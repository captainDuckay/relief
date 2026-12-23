import { Injectable, inject, signal } from '@angular/core';
import { Software } from '../machine';
import { SoftwareUpdate } from '../models';
import { UpdateState } from '../types';
import { DEMO_UPDATES, DEMO_USERS } from './constants';
import { DemoRequests } from './demo-requests';
import { aMoment } from './functions';

@Injectable()
export class DemoSoftware extends Software {
  readonly #requests = inject(DemoRequests);
  readonly #updates = signal<readonly SoftwareUpdate[]>(DEMO_UPDATES);
  readonly #state = signal<UpdateState>('idle');

  readonly updates = this.#updates.asReadonly();
  readonly state = this.#state.asReadonly();
  readonly facts = signal([
    { label: 'Computer', value: 'A browser tab' },
    { label: 'System', value: 'Relief on nothing at all' },
    { label: 'Processor', value: 'Whatever yours is' },
    { label: 'Memory', value: '16 GB' },
    { label: 'Storage', value: '40 MB free of 100 MB' },
  ]).asReadonly();

  async check(): Promise<void> {
    this.#state.set('checking');
    await aMoment();
    this.#state.set('idle');
  }

  async install(): Promise<void> {
    const allowed = await this.#requests.askPassword({
      title: 'Install the updates?',
      message: 'Type your password to let Software Update change this computer.',
      confirmLabel: 'Install',
      people: DEMO_USERS.filter(({ id }) => id !== 'guest'),
    });
    if (!allowed) return;
    this.#state.set('installing');
    await aMoment();
    this.#updates.set([]);
    this.#state.set('idle');
  }
}
