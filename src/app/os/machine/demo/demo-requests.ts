import { Injectable, computed, signal } from '@angular/core';
import { ChoiceMade, PermissionAnswer, PrintJob } from '../../../../lib/relief';
import { Requests } from '../machine';
import { FilesChosen, PasswordGiven } from '../models';
import { ProgramRequest } from '../types';
import { DEMO_PASSWORD } from './constants';
import { aMoment } from './functions';
import {
  ChoiceQuestion,
  FileQuestion,
  PairingQuestion,
  PasswordQuestion,
  PermissionQuestion,
  PrintQuestion,
} from './models';

@Injectable()
export class DemoRequests extends Requests {
  readonly #waiting = signal<readonly ProgramRequest[]>([]);
  /** Told what was answered, or null when the person did not want to. */
  readonly #answers = new Map<number, (answer: unknown) => void>();
  #asked = 0;

  readonly current = computed(() => this.#waiting()[0] ?? null);

  /** Whether the right password was given. */
  async askPassword(question: PasswordQuestion): Promise<boolean> {
    return !!(await this.#ask<true>({ ...question, kind: 'password', id: this.#asked++ }));
  }

  /** What was chosen, or null when the person did not want to. */
  askChoice(question: ChoiceQuestion): Promise<ChoiceMade | null> {
    return this.#ask({ ...question, kind: 'choice', id: this.#asked++ });
  }

  async askPermission(question: PermissionQuestion): Promise<PermissionAnswer> {
    const id = this.#asked++;
    return (await this.#ask<PermissionAnswer>({ ...question, kind: 'permission', id })) ?? 'deny';
  }

  /** Whether the person saw the same code on the device. */
  async askPairing(question: PairingQuestion): Promise<boolean> {
    return !!(await this.#ask<true>({ ...question, kind: 'pairing', id: this.#asked++ }));
  }

  askPrint(question: PrintQuestion): Promise<PrintJob | null> {
    return this.#ask({ ...question, kind: 'print', id: this.#asked++ });
  }

  askFile(question: FileQuestion): Promise<FilesChosen | null> {
    return this.#ask({ ...question, kind: 'file', id: this.#asked++ });
  }

  async givePassword(request: number, { password }: PasswordGiven): Promise<void> {
    this.#update(request, { checking: true, error: '' });
    await aMoment();
    if (password === DEMO_PASSWORD) this.#answer(request, true);
    else {
      this.#update(request, {
        checking: false,
        error: `Wrong password. It is ${DEMO_PASSWORD}.`,
      });
    }
  }

  choose(request: number, made: ChoiceMade): void {
    this.#answer(request, made);
  }

  permit(request: number, answer: PermissionAnswer): void {
    this.#answer(request, answer);
  }

  confirmPairing(request: number): void {
    this.#answer(request, true);
  }

  print(request: number, job: PrintJob): void {
    this.#answer(request, job);
  }

  giveFiles(request: number, chosen: FilesChosen): void {
    this.#answer(request, chosen);
  }

  cancel(request: number): void {
    this.#answer(request, null);
  }

  #ask<T>(request: ProgramRequest): Promise<T | null> {
    this.#waiting.update((waiting) => [...waiting, request]);
    return new Promise((answered) =>
      this.#answers.set(request.id, (answer) => answered(answer as T | null)),
    );
  }

  #answer(id: number, answer: unknown): void {
    this.#waiting.update((waiting) => waiting.filter((request) => request.id !== id));
    this.#answers.get(id)?.(answer);
    this.#answers.delete(id);
  }

  #update(id: number, change: { checking: boolean; error: string }): void {
    this.#waiting.update((waiting) =>
      waiting.map((request) => (request.id === id ? { ...request, ...change } : request)),
    );
  }
}
