import { Injectable, computed, signal } from '@angular/core';
import { ProgramRules } from '../machine';
import { withPermission, withStart } from '../functions';
import { ProgramRule } from '../models';
import { ProgramUse } from '../types';
import { DEMO_PROGRAMS } from './constants';

const ASKED_FOR: Readonly<Partial<Record<string, readonly ProgramUse[]>>> = {
  browser: ['camera', 'microphone', 'location', 'notifications'],
  music: ['notifications'],
  photos: ['camera', 'location'],
  writer: ['microphone'],
};

@Injectable()
export class DemoProgramRules extends ProgramRules {
  readonly #rules = signal<readonly ProgramRule[]>(
    DEMO_PROGRAMS.map((program) => ({
      program,
      permissions: (ASKED_FOR[program.id] ?? []).map((use) => ({
        use,
        allowed: use === 'notifications',
      })),
      startsAtSignIn: false,
    })),
  );

  readonly rules = computed(() => this.#rules());

  allow(program: string, use: ProgramUse, allowed: boolean): void {
    this.#rules.update((rules) => withPermission(rules, program, use, allowed));
  }

  startAtSignIn(program: string, starts: boolean): void {
    this.#rules.update((rules) => withStart(rules, program, starts));
  }
}
