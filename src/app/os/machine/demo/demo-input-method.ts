import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ClientBox, measureText, readPitch, tileGeometry } from '../../../../lib/relief';
import { InputDevices, InputMethod } from '../machine';
import { Composing } from '../models';

const JAPANESE = 'jp';
const PER_PAGE = 9;
/** Tiles from the edge of a field to its text. */
const FIELD_PADDING = 5;

/** A few words, by how they sound. A real input method knows them all. */
const WORDS: Readonly<Record<string, readonly string[]>> = {
  nihongo: ['日本語', 'にほんご', 'ニホンゴ'],
  toukyou: ['東京', 'とうきょう', 'トウキョウ'],
  shorui: ['書類', 'しょるい', 'ショルイ', '種類'],
  sakura: ['桜', 'さくら', 'サクラ', '佐倉'],
  konnichiha: ['こんにちは', '今日は', 'コンニチハ'],
  kou: ['高', '校', '港', '公', '工', '口', '光', '広', '航', '考', '孝', '交', '香', 'こう'],
};

type Field = HTMLInputElement | HTMLTextAreaElement;

interface Typing {
  readonly field: Field;
  readonly word: string;
  /** Where the word ends in the text of the field. */
  readonly end: number;
}

const isField = (target: EventTarget | null): target is Field =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement && ['text', 'search'].includes(target.type));

/** The box of the word being typed, from where its field stands and what is before it on the line. */
function wordBox({ field, word, end }: Typing): ClientBox {
  const box = field.getBoundingClientRect();
  const { cssTile } = tileGeometry(readPitch(field), devicePixelRatio);
  const before =
    field.value
      .slice(0, end - word.length)
      .split('\n')
      .at(-1) ?? '';
  return {
    left: box.left + (FIELD_PADDING + measureText(before)) * cssTile,
    top: box.top,
    width: measureText(word) * cssTile,
    height: box.height,
  };
}

/** Turns a few Japanese words typed with Latin letters into choices, while the layout is Japanese. */
@Injectable()
export class DemoInputMethod extends InputMethod {
  readonly #devices = inject(InputDevices);
  readonly #typing = signal<Typing | null>(null);
  readonly #page = signal(0);
  readonly #chosen = signal(0);

  readonly composing = computed<Composing | null>(() => {
    const typing = this.#typing();
    if (!typing || this.#devices.layout() !== JAPANESE) return null;
    const words = WORDS[typing.word];
    const start = this.#page() * PER_PAGE;
    return {
      text: typing.word,
      at: wordBox(typing),
      candidates: words.slice(start, start + PER_PAGE),
      chosen: this.#chosen(),
      hasPrevious: start > 0,
      hasNext: start + PER_PAGE < words.length,
    };
  });

  constructor() {
    super();
    const onInput = ({ target }: Event) => this.#read(target);
    // A field can lose focus because it is being taken away, in the middle of drawing.
    const onLeave = () => queueMicrotask(() => this.cancel());
    document.addEventListener('input', onInput);
    document.addEventListener('focusout', onLeave);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('input', onInput);
      document.removeEventListener('focusout', onLeave);
    });
  }

  highlight(index: number): void {
    this.#chosen.set(index);
  }

  choose(index: number): void {
    const typing = this.#typing();
    const word = this.composing()?.candidates[index];
    if (!typing || !word) return;
    const { field, end } = typing;
    this.cancel();
    field.setRangeText(word, end - typing.word.length, end, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  turnPage(step: -1 | 1): void {
    this.#page.update((page) => page + step);
    this.#chosen.set(0);
  }

  cancel(): void {
    this.#typing.set(null);
  }

  #read(target: EventTarget | null): void {
    this.#page.set(0);
    this.#chosen.set(0);
    const end = isField(target) ? (target.selectionEnd ?? 0) : 0;
    const word = isField(target) ? /[a-z]+$/.exec(target.value.slice(0, end))?.[0] : undefined;
    const isKnown = isField(target) && !!word && Object.hasOwn(WORDS, word);
    this.#typing.set(isKnown ? { field: target, word, end } : null);
  }
}
