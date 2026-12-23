import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';
import { afterKey } from './functions';

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Fields with a caret that a script may move. */
const FIELDS =
  'textarea, input:not([type]), input:is([type=text], [type=search], [type=password], [type=url], [type=tel])';

const isField = (element: Element | null): element is Field => !!element?.matches(FIELDS);

/**
 * Plays the keys of the screen keyboard in the page: in the field that has
 * the focus, or had it last when the focus is on the screen keyboard itself.
 */
@Injectable()
export class DemoTyping {
  readonly #document = inject(DOCUMENT);
  #last: Element | null = null;

  readonly #remembering = (() => {
    const remember = ({ target }: FocusEvent) => {
      const element = target as Element;
      if (!element.closest('rl-screen-keyboard')) this.#last = element;
    };
    this.#document.addEventListener('focusin', remember);
    inject(DestroyRef).onDestroy(() => this.#document.removeEventListener('focusin', remember));
    return true;
  })();

  type(key: string): void {
    const { activeElement } = this.#document;
    const target = activeElement?.closest('rl-screen-keyboard') ? this.#last : activeElement;
    if (!target?.isConnected) return;
    const press = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    const goesOn = target.dispatchEvent(press);
    if (goesOn && isField(target)) this.#edit(target, key);
    else if (goesOn && target instanceof HTMLElement && target.isContentEditable) this.#write(key);
    else if (goesOn && (key === 'Enter' || key === ' ')) target.closest('button')?.click();
    target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
  }

  /** Text without a value, such as a document: the browser edits it as it does for real keys. */
  #write(key: string): void {
    if (key === 'Backspace') this.#document.execCommand('delete');
    else if (key === 'Enter') this.#document.execCommand('insertParagraph');
    else if (key === 'ArrowLeft') getSelection()?.modify('move', 'backward', 'character');
    else if (key === 'ArrowRight') getSelection()?.modify('move', 'forward', 'character');
    else if ([...key].length === 1) this.#document.execCommand('insertText', false, key);
  }

  #edit(field: Field, key: string): void {
    if (field.readOnly || field.disabled) return;
    if (key === 'Enter' && !field.matches('textarea')) return field.form?.requestSubmit();
    const { value } = field;
    const [start, end] = [field.selectionStart ?? value.length, field.selectionEnd ?? value.length];
    const next = afterKey({ value, start, end }, key);
    if (!next) return;
    if (next.value !== value) {
      field.value = next.value;
      field.dispatchEvent(new InputEvent('input', { bubbles: true, data: key }));
    }
    field.setSelectionRange(next.start, next.end);
    field.dispatchEvent(new Event('select', { bubbles: true }));
  }
}
