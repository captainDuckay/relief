import { Injectable, inject, signal } from '@angular/core';
import { Disks } from '../machine';
import { Volume } from '../models';
import { aMoment } from './functions';
import { DemoPrograms } from './demo-programs';

const CARD: Volume = {
  id: 'card',
  name: 'Photo card',
  removable: true,
  space: '32 GB, 12 GB free',
};

/** A card from a camera is in the computer. Photos shows what is on it. */
@Injectable()
export class DemoDisks extends Disks {
  readonly #programs = inject(DemoPrograms);
  readonly #volumes = signal<readonly Volume[]>([CARD]);

  readonly volumes = this.#volumes.asReadonly();

  open(): void {
    this.#programs.launch('photos');
  }

  async eject(volume: string): Promise<boolean> {
    if (this.#programs.windows().some(({ program }) => program === 'photos')) return false;
    await aMoment();
    this.#volumes.update((volumes) => volumes.filter(({ id }) => id !== volume));
    return true;
  }
}
