import { Injectable, computed, signal } from '@angular/core';
import { describeContents } from './functions';
import { ClipboardContents, ClipboardItem } from './models';
import { ClipboardMode } from './types';

/**
 * The system clipboard for things on the desktop: cut, copy and paste
 * items, and see what is on it. A paste after a cut hands the items over
 * and empties the clipboard, so they are moved once; a paste after a copy
 * leaves them there to paste again.
 */
@Injectable({ providedIn: 'root' })
export class ReliefClipboard {
  readonly #contents = signal<ClipboardContents | null>(null);

  /** What is on the clipboard, or null. */
  readonly contents = this.#contents.asReadonly();
  readonly items = computed(() => this.#contents()?.items ?? []);
  readonly isEmpty = computed(() => this.items().length === 0);
  /** Whether the items were cut, so the place they came from can show them dimmed. */
  readonly isCut = computed(() => this.#contents()?.mode === 'cut');
  /** A sentence about what is on it, for menus and the clipboard viewer. */
  readonly description = computed(() => describeContents(this.#contents()));

  copy<T extends ClipboardItem>(items: readonly T[], source: string | null = null): void {
    this.#put(items, 'copy', source);
  }

  cut<T extends ClipboardItem>(items: readonly T[], source: string | null = null): void {
    this.#put(items, 'cut', source);
  }

  /** Takes what is on the clipboard to paste; null when it is empty. A cut is emptied by it. */
  paste<T extends ClipboardItem = ClipboardItem>(): ClipboardContents<T> | null {
    const contents = this.#contents() as ClipboardContents<T> | null;
    if (!contents?.items.length) return null;
    if (contents.mode === 'cut') this.#contents.set(null);
    return contents;
  }

  /** Whether an item is waiting on the clipboard after a cut. */
  isCutItem(id: string): boolean {
    return this.isCut() && this.items().some((item) => item.id === id);
  }

  clear(): void {
    this.#contents.set(null);
  }

  #put(items: readonly ClipboardItem[], mode: ClipboardMode, source: string | null): void {
    this.#contents.set(items.length ? { items: [...items], mode, source } : null);
  }
}
