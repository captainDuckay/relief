import { Injectable, computed, inject, signal } from '@angular/core';
import { PROGRAM_PICTURES } from '../../../../stories/program-pictures';
import { Players } from '../machine';
import { NowPlaying } from '../models';
import { DemoPrograms } from './demo-programs';

const TRACKS = [
  { title: 'Pale planes', progress: 40 },
  { title: 'One bit per pixel', progress: 0 },
  { title: 'The gap between', progress: 0 },
] as const;

/** Music, paused in the middle of a record. */
@Injectable()
export class DemoPlayers extends Players {
  readonly #programs = inject(DemoPrograms);
  readonly #track = signal(0);
  readonly #sought = signal<number | null>(null);
  readonly #playing = signal(false);

  readonly current = computed<NowPlaying>(() => ({
    ...TRACKS[this.#track()],
    artist: 'The Tilers',
    picture: PROGRAM_PICTURES.music,
    playing: this.#playing(),
    progress: this.#sought() ?? TRACKS[this.#track()].progress,
    canPrevious: true,
    canNext: true,
    canSeek: true,
    canShow: true,
  }));

  toggle(): void {
    this.#playing.update((playing) => !playing);
  }

  seek(progress: number): void {
    this.#sought.set(progress);
  }

  show(): void {
    this.#programs.bringToFront('music');
  }

  next(): void {
    this.#go(1);
  }

  previous(): void {
    this.#go(-1);
  }

  #go(by: number): void {
    this.#track.update((track) => (track + by + TRACKS.length) % TRACKS.length);
    this.#sought.set(null);
    this.#playing.set(true);
  }
}
