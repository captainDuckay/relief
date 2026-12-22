/* oxlint-disable */
/** The part of the DOM that Angular's renderer and the Relief components touch, and no more. */

export const dirty = {
  /** Every style has to be worked out again. */
  style: true,
  paint: true,
  /** What else happened to which element, in the words of `Sheets.reach` or one of `MARK`. */
  marks: new Map<StageElement, Set<string>>(),
  /** Boxes out of flow of elements that were taken away. */
  gone: [] as any[],
};
export const MARK = {
  /** It is new here, with all that is in it. */
  placed: '+',
  /** Something its style depends on changed that no selector asks for. */
  own: '!',
  /** Its style is the same, but what is in it has to be laid out again. */
  inside: '#',
  /** Its children have other neighbours. */
  children: ':children',
};
export function mark(el: StageNode | null, ...what: string[]): void {
  if (!(el instanceof StageElement)) return;
  // What has no style yet gets all of it at once, when its parent comes to it.
  if (!el.computed && what[0] !== MARK.placed) return;
  let marks = dirty.marks.get(el);
  if (!marks) dirty.marks.set(el, (marks = new Set()));
  for (const w of what) marks.add(w);
}

export type Listener = ((e: StageEvent) => unknown) | { handleEvent(e: StageEvent): unknown };

export class StageEvent {
  type: string;
  bubbles: boolean;
  cancelable: boolean;
  defaultPrevented = false;
  target: StageTarget | null = null;
  currentTarget: StageTarget | null = null;
  timeStamp = performance.now();
  stopped = false;
  halted = false;
  [key: string]: unknown;
  constructor(type: string, init: Record<string, unknown> = {}) {
    this.type = type;
    this.bubbles = false;
    this.cancelable = false;
    Object.assign(this, init);
  }
  preventDefault(): void {
    if (this.cancelable) this.defaultPrevented = true;
  }
  stopPropagation(): void {
    this.stopped = true;
  }
  stopImmediatePropagation(): void {
    this.stopped = this.halted = true;
  }
  composedPath(): StageTarget[] {
    const path: StageTarget[] = [];
    for (let t: StageTarget | null = this.target; t; t = t.eventParent()) path.push(t);
    return path;
  }
}

interface Entry {
  fn: Listener;
  capture: boolean;
  once: boolean;
}

export class StageTarget {
  #listeners = new Map<string, Entry[]>();
  eventParent(): StageTarget | null {
    return null;
  }
  addEventListener(
    type: string,
    fn: Listener,
    opts?: boolean | { capture?: boolean; once?: boolean },
  ) {
    if (!fn) return;
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture;
    const once = typeof opts === 'object' && !!opts?.once;
    const list = this.#listeners.get(type) ?? [];
    if (!list.some((l) => l.fn === fn && l.capture === capture)) list.push({ fn, capture, once });
    this.#listeners.set(type, list);
  }
  removeEventListener(type: string, fn: Listener, opts?: boolean | { capture?: boolean }) {
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture;
    const list = this.#listeners.get(type);
    if (list)
      this.#listeners.set(
        type,
        list.filter((l) => !(l.fn === fn && l.capture === capture)),
      );
  }
  #run(e: StageEvent, capture: boolean | null): void {
    e.currentTarget = this;
    for (const l of this.#listeners.get(e.type) ?? []) {
      if (capture !== null && l.capture !== capture) continue;
      if (l.once) this.removeEventListener(e.type, l.fn, l.capture);
      if (typeof l.fn === 'function') l.fn.call(this, e);
      else l.fn.handleEvent(e);
      if (e.halted) return;
    }
  }
  dispatchEvent(e: StageEvent): boolean {
    e.target ??= this;
    const path: StageTarget[] = [];
    for (let t = this.eventParent(); t; t = t.eventParent()) path.push(t);
    for (let i = path.length - 1; i >= 0 && !e.stopped; i--) path[i].#run(e, true);
    if (!e.stopped) this.#run(e, null);
    if (e.bubbles) for (const t of path) if (!e.stopped) t.#run(e, false);
    e.currentTarget = null;
    return !e.defaultPrevented;
  }
}

export class StageNode extends StageTarget {
  static readonly ELEMENT_NODE = 1;
  static readonly TEXT_NODE = 3;
  static readonly COMMENT_NODE = 8;
  static readonly DOCUMENT_NODE = 9;
  readonly nodeType: number = 0;
  parentNode: StageNode | null = null;
  readonly childNodes: StageNode[] = [];
  previousSibling: StageNode | null = null;
  nextSibling: StageNode | null = null;
  ownerDocument: StageDocument;
  constructor(doc: StageDocument | null) {
    super();
    this.ownerDocument = doc as StageDocument;
  }
  override eventParent(): StageTarget | null {
    return this.parentNode;
  }
  get parentElement(): StageElement | null {
    return this.parentNode instanceof StageElement ? this.parentNode : null;
  }
  get firstChild(): StageNode | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): StageNode | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }
  get isConnected(): boolean {
    let n: StageNode | null = this;
    while (n.parentNode) n = n.parentNode;
    return n.nodeType === 9;
  }
  getRootNode(): StageNode {
    let n: StageNode = this;
    while (n.parentNode) n = n.parentNode;
    return n;
  }
  contains(other: StageNode | null): boolean {
    for (let n = other; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  appendChild<T extends StageNode>(child: T): T {
    return this.insertBefore(child, null);
  }
  insertBefore<T extends StageNode>(child: T, ref: StageNode | null): T {
    if (child instanceof StageFragment) {
      for (const c of [...child.childNodes]) this.insertBefore(c, ref);
      return child;
    }
    if (ref === child) ref = child.nextSibling;
    child.remove();
    const at = ref ? this.childNodes.indexOf(ref) : this.childNodes.length;
    const prev = this.childNodes[at - 1] ?? null;
    this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    child.previousSibling = prev;
    child.nextSibling = ref;
    if (prev) prev.nextSibling = child;
    if (ref) ref.previousSibling = child;
    if (child instanceof StageElement) {
      mark(child, MARK.placed);
      mark(this, MARK.children, ':empty');
    } else if (child instanceof StageText) mark(this, MARK.inside, ':empty');
    this.childrenChanged();
    return child;
  }
  removeChild<T extends StageNode>(child: T): T {
    const at = this.childNodes.indexOf(child);
    if (at < 0) return child;
    this.childNodes.splice(at, 1);
    if (child.previousSibling) child.previousSibling.nextSibling = child.nextSibling;
    if (child.nextSibling) child.nextSibling.previousSibling = child.previousSibling;
    child.parentNode = child.previousSibling = child.nextSibling = null;
    if (child instanceof StageElement) {
      mark(this, MARK.children, ':empty');
      if (child.box?.outOfFlow) dirty.gone.push(child.box);
      else if (child.computed) mark(this, MARK.inside);
    } else if (child instanceof StageText) mark(this, MARK.inside, ':empty');
    this.childrenChanged();
    const doc = this.ownerDocument;
    if (doc?.activeElement && doc.activeElement !== doc.body && child.contains(doc.activeElement))
      doc.dropFocus(this);
    return child;
  }
  replaceChild(next: StageNode, old: StageNode): StageNode {
    this.insertBefore(next, old);
    return this.removeChild(old);
  }
  remove(): void {
    this.parentNode?.removeChild(this);
  }
  after(node: StageNode): void {
    this.parentNode?.insertBefore(node, this.nextSibling);
  }
  before(node: StageNode): void {
    this.parentNode?.insertBefore(node, this);
  }
  append(...nodes: StageNode[]): void {
    for (const n of nodes) this.appendChild(n);
  }
  childrenChanged(): void {}
  get textContent(): string {
    return this.childNodes.map((c) => c.textContent).join('');
  }
  set textContent(value: string) {
    for (const c of [...this.childNodes]) this.removeChild(c);
    if (value) this.appendChild(new StageText(this.ownerDocument, String(value)));
  }
}

export class StageText extends StageNode {
  override readonly nodeType = 3;
  readonly nodeName = '#text';
  #data: string;
  constructor(doc: StageDocument, data: string) {
    super(doc);
    this.#data = data;
  }
  get data(): string {
    return this.#data;
  }
  set data(v: string) {
    if (this.#data === String(v)) return;
    this.#data = String(v);
    mark(this.parentNode, MARK.inside, ':empty');
    (this.parentNode as StageElement | null)?.childrenChanged();
  }
  get nodeValue(): string {
    return this.#data;
  }
  set nodeValue(v: string) {
    this.data = v;
  }
  override get textContent(): string {
    return this.#data;
  }
  override set textContent(v: string) {
    this.data = v;
  }
}

export class StageComment extends StageNode {
  override readonly nodeType = 8;
  readonly nodeName = '#comment';
  data: string;
  constructor(doc: StageDocument, data: string) {
    super(doc);
    this.data = data;
  }
  override get textContent(): string {
    return '';
  }
  override set textContent(_v: string) {}
}

export class StageFragment extends StageNode {
  override readonly nodeType = 11;
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

export class InlineStyle {
  readonly props = new Map<string, string>();
  /** Counts the changes. */
  version = 0;
  readonly el: StageElement;
  constructor(el: StageElement) {
    this.el = el;
  }
  setProperty(name: string, value: string | null): void {
    if (value === null || value === undefined || value === '')
      return void this.removeProperty(name);
    const text = String(value);
    if (this.props.get(name) === text) return;
    this.props.set(name, text);
    this.#changed();
  }
  removeProperty(name: string): void {
    if (this.props.delete(name)) this.#changed();
  }
  #changed(): void {
    this.version++;
    mark(this.el, MARK.own);
  }
  getPropertyValue(name: string): string {
    return this.props.get(name) ?? '';
  }
  set cssText(text: string) {
    this.props.clear();
    for (const d of text.split(';')) {
      const i = d.indexOf(':');
      if (i > 0) this.props.set(d.slice(0, i).trim(), d.slice(i + 1).trim());
    }
    this.#changed();
  }
}

const styleProxy: ProxyHandler<InlineStyle> = {
  get(t, k) {
    if (typeof k !== 'string') return Reflect.get(t, k);
    if (k in t) {
      const v = Reflect.get(t, k) as unknown;
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    }
    return t.getPropertyValue(kebab(k));
  },
  set(t, k, v) {
    if (k === 'cssText') t.cssText = v as string;
    else if (typeof k === 'string') t.setProperty(kebab(k), v as string);
    return true;
  },
};

export class ClassList {
  readonly set = new Set<string>();
  readonly el: StageElement;
  constructor(el: StageElement) {
    this.el = el;
  }
  add(...names: string[]): void {
    for (const n of names) {
      if (this.set.has(n)) continue;
      this.set.add(n);
      mark(this.el, `.${n}`, '[class');
    }
  }
  remove(...names: string[]): void {
    for (const n of names) if (this.set.delete(n)) mark(this.el, `.${n}`, '[class');
  }
  contains(n: string): boolean {
    return this.set.has(n);
  }
  toggle(n: string, on = !this.set.has(n)): boolean {
    if (on) this.add(n);
    else this.remove(n);
    return on;
  }
}

const REFLECTED: Record<string, string> = {
  id: 'id',
  type: 'type',
  name: 'name',
  title: 'title',
  role: 'role',
  htmlFor: 'for',
  href: 'href',
  placeholder: 'placeholder',
};

export class StageElement extends StageNode {
  override readonly nodeType = 1;
  readonly localName: string;
  readonly attrs = new Map<string, string>();
  readonly classList = new ClassList(this);
  readonly inline = new InlineStyle(this);
  readonly style = new Proxy(this.inline, styleProxy);
  /** Filled in by the style and layout passes. */
  computed: any = null;
  box: any = null;
  /** The style that `box` was laid out and is painted with. */
  laid: any = null;
  scrollX = 0;
  scrollY = 0;
  tiles: any = null;

  constructor(doc: StageDocument, name: string) {
    super(doc);
    this.localName = name;
  }
  get tagName(): string {
    return this.localName.toUpperCase();
  }
  get nodeName(): string {
    return this.tagName;
  }
  get children(): StageElement[] {
    return this.childNodes.filter((n): n is StageElement => n instanceof StageElement);
  }
  get firstElementChild(): StageElement | null {
    return this.children[0] ?? null;
  }
  get nextElementSibling(): StageElement | null {
    let n = this.nextSibling;
    while (n && !(n instanceof StageElement)) n = n.nextSibling;
    return n as StageElement | null;
  }
  get previousElementSibling(): StageElement | null {
    let n = this.previousSibling;
    while (n && !(n instanceof StageElement)) n = n.previousSibling;
    return n as StageElement | null;
  }
  getAttribute(name: string): string | null {
    if (name === 'class') return this.className || null;
    return this.attrs.get(name) ?? null;
  }
  hasAttribute(name: string): boolean {
    return name === 'class' ? this.classList.set.size > 0 : this.attrs.has(name);
  }
  setAttribute(name: string, value: string): void {
    const text = String(value);
    if (name === 'class') return void (this.className = text);
    if (name === 'style') return void (this.inline.cssText = text);
    if (this.attrs.get(name) === text) return;
    this.attrs.set(name, text);
    this.#marked(name);
    if (this.ownerDocument) this.ownerDocument.attributeChanged(this, name);
  }
  removeAttribute(name: string): void {
    if (this.attrs.delete(name)) this.#marked(name);
  }
  #marked(name: string): void {
    mark(this, `[${name}`);
    if (name === 'hidden' || name === 'open') mark(this, MARK.own);
  }
  toggleAttribute(name: string, on = !this.hasAttribute(name)): void {
    if (on) this.setAttribute(name, '');
    else this.removeAttribute(name);
  }
  get className(): string {
    return [...this.classList.set].join(' ');
  }
  set className(v: string) {
    const { set } = this.classList;
    const next = new Set(String(v).split(/\s+/).filter(Boolean));
    this.classList.remove(...[...set].filter((c) => !next.has(c)));
    this.classList.add(...next);
  }
  get hidden(): boolean {
    return this.hasAttribute('hidden');
  }
  set hidden(v: boolean) {
    this.toggleAttribute('hidden', !!v);
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', !!v);
  }
  get tabIndex(): number {
    const t = this.attrs.get('tabindex');
    if (t !== undefined) return Number(t);
    return /^(button|input|textarea|a|select)$/.test(this.localName) ? 0 : -1;
  }
  set tabIndex(v: number) {
    this.setAttribute('tabindex', String(v));
  }
  readonly dataset: Record<string, string | undefined> = new Proxy({} as Record<string, string>, {
    get: (_t, k) => this.attrs.get(`data-${kebab(String(k))}`),
    set: (_t, k, v) => (this.setAttribute(`data-${kebab(String(k))}`, v as string), true),
    deleteProperty: (_t, k) => (this.removeAttribute(`data-${kebab(String(k))}`), true),
  });
  set innerHTML(v: string) {
    this.textContent = v.replace(/<[^>]*>/g, '');
  }
  matches(selector: string): boolean {
    return this.ownerDocument.engine.matches(this, selector);
  }
  closest(selector: string): StageElement | null {
    for (let n: StageElement | null = this; n; n = n.parentElement)
      if (n.matches(selector)) return n;
    return null;
  }
  querySelectorAll(selector: string): StageElement[] {
    const out: StageElement[] = [];
    const walk = (n: StageNode) => {
      for (const c of n.childNodes) {
        if (!(c instanceof StageElement)) continue;
        if (c.matches(selector)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector: string): StageElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  cloneNode(deep = false): StageElement {
    const c = this.ownerDocument.createElement(this.localName);
    for (const [k, v] of this.attrs) c.attrs.set(k, v);
    for (const n of this.classList.set) c.classList.set.add(n);
    for (const [k, v] of this.inline.props) c.inline.props.set(k, v);
    if (deep)
      for (const n of this.childNodes)
        c.appendChild(
          n instanceof StageElement
            ? n.cloneNode(true)
            : new StageText(this.ownerDocument, n.textContent),
        );
    return c;
  }
  focus(opts?: { focusVisible?: boolean }): void {
    this.ownerDocument.setFocus(this, opts?.focusVisible);
  }
  blur(): void {
    if (this.ownerDocument.activeElement === this) this.ownerDocument.setFocus(null);
  }
  click(): void {
    this.dispatchEvent(
      new StageEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 0 }),
    );
  }
  getAnimations(): { finished: Promise<void> }[] {
    return [];
  }
  setPointerCapture(_id?: number): void {
    this.ownerDocument.pointerCapture = this;
  }
  releasePointerCapture(_id?: number): void {
    if (this.ownerDocument.pointerCapture === this) this.ownerDocument.pointerCapture = null;
  }
  hasPointerCapture(_id?: number): boolean {
    return this.ownerDocument.pointerCapture === this;
  }
  #metrics() {
    return this.ownerDocument.engine.metrics(this);
  }
  getBoundingClientRect() {
    return this.#metrics().rect;
  }
  get clientWidth(): number {
    return Math.round(this.#metrics().clientWidth);
  }
  get clientHeight(): number {
    return Math.round(this.#metrics().clientHeight);
  }
  get offsetWidth(): number {
    return Math.round(this.#metrics().rect.width);
  }
  get offsetHeight(): number {
    return Math.round(this.#metrics().rect.height);
  }
  get offsetTop(): number {
    return Math.round(this.#metrics().offsetTop);
  }
  get offsetLeft(): number {
    return Math.round(this.#metrics().offsetLeft);
  }
  get scrollHeight(): number {
    return Math.round(this.#metrics().scrollHeight);
  }
  get scrollWidth(): number {
    return Math.round(this.#metrics().scrollWidth);
  }
  get scrollTop(): number {
    return this.scrollY;
  }
  set scrollTop(v: number) {
    this.scrollTo(this.scrollX, v);
  }
  get scrollLeft(): number {
    return this.scrollX;
  }
  set scrollLeft(v: number) {
    this.scrollTo(v, this.scrollY);
  }
  scrollTo(x: number | { left?: number; top?: number }, y?: number): void {
    const to = typeof x === 'object' ? x : { left: x, top: y };
    const m = this.#metrics();
    const clampTo = (v: number, max: number) => Math.min(Math.max(0, max), Math.max(0, v));
    const nx = clampTo(to.left ?? this.scrollX, m.scrollWidth - m.clientWidth);
    const ny = clampTo(to.top ?? this.scrollY, m.scrollHeight - m.clientHeight);
    if (nx === this.scrollX && ny === this.scrollY) return;
    this.scrollX = nx;
    this.scrollY = ny;
    mark(this, MARK.inside);
    this.ownerDocument.engine.scrolled(this);
  }
  scrollBy(by: { left?: number; top?: number }): void {
    this.scrollTo(this.scrollX + (by.left ?? 0), this.scrollY + (by.top ?? 0));
  }
  scrollIntoView(): void {
    const mine = this.getBoundingClientRect();
    for (let p = this.parentElement; p; p = p.parentElement) {
      if (!p.box?.scrolls) continue;
      const theirs = p.getBoundingClientRect();
      if (mine.top < theirs.top) p.scrollBy({ top: mine.top - theirs.top });
      else if (mine.bottom > theirs.bottom) p.scrollBy({ top: mine.bottom - theirs.bottom });
    }
  }
}
for (const [prop, attr] of Object.entries(REFLECTED)) {
  Object.defineProperty(StageElement.prototype, prop, {
    configurable: true,
    get(this: StageElement) {
      return this.getAttribute(attr) ?? '';
    },
    set(this: StageElement, v: string) {
      this.setAttribute(attr, v);
    },
  });
}

/** A text field, checkbox, radio or range: only the state, since Relief draws all of it. */
export class StageInput extends StageElement {
  #value = '';
  #checked = false;
  selectionStart = 0;
  selectionEnd = 0;
  selectionDirection = 'none';
  get value(): string {
    return this.localName === 'textarea' || this.#value || this.type !== 'checkbox'
      ? this.#value
      : 'on';
  }
  set value(v: string) {
    const next = v === null || v === undefined ? '' : String(v);
    if (next === this.#value) return;
    this.#value = next;
    this.selectionStart = this.selectionEnd = next.length;
  }
  declare type: string;
  get valueAsNumber(): number {
    return Number(this.#value);
  }
  get min(): string {
    return this.getAttribute('min') ?? '0';
  }
  set min(v: string) {
    this.setAttribute('min', v);
  }
  get max(): string {
    return this.getAttribute('max') ?? '100';
  }
  set max(v: string) {
    this.setAttribute('max', v);
  }
  get step(): string {
    return this.getAttribute('step') ?? '1';
  }
  set step(v: string) {
    this.setAttribute('step', v);
  }
  get checked(): boolean {
    return this.#checked;
  }
  set checked(v: boolean) {
    if (this.#checked === !!v) return;
    this.#checked = !!v;
    mark(this, ':checked');
  }
  setSelectionRange(start: number, end: number, direction = 'none'): void {
    const n = this.#value.length;
    this.selectionStart = Math.min(n, Math.max(0, start));
    this.selectionEnd = Math.min(n, Math.max(this.selectionStart, end));
    this.selectionDirection = direction;
    this.dispatchEvent(new StageEvent('selectionchange', { bubbles: true }));
  }
  select(): void {
    this.setSelectionRange(0, this.#value.length);
  }
  /** Replaces the selection, as typing does. */
  type_(text: string): void {
    const v = this.#value;
    this.#value = v.slice(0, this.selectionStart) + text + v.slice(this.selectionEnd);
    this.selectionStart = this.selectionEnd = this.selectionStart + text.length;
    this.dispatchEvent(new StageEvent('input', { bubbles: true, data: text }));
  }
}

export class StageDialog extends StageElement {
  returnValue = '';
  #returnTo: StageElement | null = null;
  get open(): boolean {
    return this.hasAttribute('open');
  }
  showModal(): void {
    this.setAttribute('open', '');
    this.ownerDocument.topLayer.push(this);
    this.#returnTo = this.ownerDocument.activeElement;
    this.ownerDocument.focusFirstIn(this);
  }
  show(): void {
    this.setAttribute('open', '');
  }
  close(value = ''): void {
    if (!this.open) return;
    this.returnValue = value;
    this.removeAttribute('open');
    const layer = this.ownerDocument.topLayer;
    if (layer.includes(this)) layer.splice(layer.indexOf(this), 1);
    this.#returnTo?.focus();
    queueMicrotask(() => this.dispatchEvent(new StageEvent('close')));
  }
}

export class StageStyleElement extends StageElement {
  override childrenChanged(): void {
    this.ownerDocument.engine.sheetsChanged();
  }
}

/** Painting is not done through a canvas here: `painter.ts` hands the bitmap straight to it. */
export class StageCanvas extends StageElement {
  width = 0;
  height = 0;
  getContext(): null {
    return null;
  }
}

export interface Engine {
  matches(el: StageElement, selector: string): boolean;
  metrics(el: StageElement): any;
  scrolled(el: StageElement): void;
  sheetsChanged(): void;
}

export class StageDocument extends StageNode {
  override readonly nodeType = 9;
  readonly nodeName = '#document';
  engine!: Engine;
  defaultView: any = null;
  documentElement!: StageElement;
  head!: StageElement;
  body!: StageElement;
  activeElement: StageElement | null = null;
  focusVisible = false;
  /** Until something is pressed, focus shows as it does for a keyboard. */
  keyboardMode = true;
  pointerCapture: StageElement | null = null;
  readonly topLayer: StageElement[] = [];
  readonly attributeObservers = new Set<(el: StageElement, name: string) => void>();
  readyState = 'complete';
  baseURI = 'stage:///';
  cookie = '';
  title = '';
  visibilityState = 'visible';
  hidden = false;
  constructor() {
    super(null);
    this.ownerDocument = this;
  }
  build(): void {
    this.documentElement = this.appendChild(this.createElement('html'));
    this.head = this.documentElement.appendChild(this.createElement('head'));
    this.body = this.documentElement.appendChild(this.createElement('body'));
    this.activeElement = this.body;
  }
  override eventParent(): StageTarget | null {
    return this.defaultView;
  }
  createElement(name: string): StageElement {
    const n = name.toLowerCase();
    if (n === 'input' || n === 'textarea') return new StageInput(this, n);
    if (n === 'dialog') return new StageDialog(this, n);
    if (n === 'style') return new StageStyleElement(this, n);
    if (n === 'canvas') return new StageCanvas(this, n);
    return new StageElement(this, n);
  }
  createElementNS(_ns: string, name: string): StageElement {
    return this.createElement(name);
  }
  createTextNode(data: string): StageText {
    return new StageText(this, data);
  }
  createComment(data: string): StageComment {
    return new StageComment(this, data);
  }
  createDocumentFragment(): StageFragment {
    return new StageFragment(this);
  }
  querySelector(s: string): StageElement | null {
    return this.documentElement.matches(s)
      ? this.documentElement
      : this.documentElement.querySelector(s);
  }
  querySelectorAll(s: string): StageElement[] {
    return this.documentElement.querySelectorAll(s);
  }
  getElementById(id: string): StageElement | null {
    return this.querySelector(`#${id}`);
  }
  elementFromPoint(x: number, y: number): StageElement | null {
    return this.defaultView.hitTest(x, y);
  }
  hasFocus(): boolean {
    return true;
  }
  attributeChanged(el: StageElement, name: string): void {
    for (const fn of this.attributeObservers) fn(el, name);
  }
  /** `from` is where the focus was in. */
  dropFocus(from: StageNode): void {
    this.activeElement = this.body;
    this.#focusMoved(from);
    this.#focusMoved(this.body);
  }
  #focusMoved(el: StageNode | null): void {
    mark(el, ':focus', ':focus-visible');
    for (let e = el; e; e = e.parentNode) mark(e, ':focus-within');
  }
  focusFirstIn(root: StageElement): void {
    const first = root
      .querySelectorAll('*')
      .find((e) => e.hasAttribute('autofocus') || (e.tabIndex >= 0 && !e.disabled));
    (first ?? root).focus();
  }
  setFocus(el: StageElement | null, visible?: boolean): void {
    const next = el ?? this.body;
    const prev = this.activeElement;
    if (next === prev || (el && (el.disabled || (el.tabIndex < 0 && !el.hasAttribute('tabindex')))))
      return;
    this.activeElement = next;
    this.focusVisible = visible ?? (this.keyboardMode || next instanceof StageInput);
    this.#focusMoved(prev);
    this.#focusMoved(next);
    if (prev && prev !== this.body) {
      prev.dispatchEvent(new StageEvent('blur', { relatedTarget: el }));
      prev.dispatchEvent(new StageEvent('focusout', { bubbles: true, relatedTarget: el }));
    }
    if (el) {
      el.dispatchEvent(new StageEvent('focus', { relatedTarget: prev }));
      el.dispatchEvent(new StageEvent('focusin', { bubbles: true, relatedTarget: prev }));
    }
  }
}

export { camel, kebab };
