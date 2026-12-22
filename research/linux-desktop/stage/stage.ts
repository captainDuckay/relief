/* oxlint-disable */
/** The window around the DOM: frame loop, observers, focus and input. Its host only pumps it. */
import { Sheets, length, matchesText, mediaMatches, preferences, state, viewport } from './css.ts';
import type { Computed } from './css.ts';
import {
  Engine,
  StageCanvas,
  StageComment,
  StageDialog,
  StageDocument,
  StageElement,
  StageEvent,
  StageFragment,
  StageInput,
  StageNode,
  StageStyleElement,
  StageTarget,
  StageText,
  dirty,
} from './dom.ts';
import { Box, layoutTree, move } from './layout.ts';
import { Compositor, clipOf } from './paint.ts';

export interface Host {
  now(): number;
  /** Overrides the wall clock, so that a test can be the same twice. */
  date?: () => number;
}
export interface Modifiers {
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

interface Timer {
  id: number;
  at: number;
  every: number;
  fn: (...a: unknown[]) => void;
  args: unknown[];
}
interface Observer {
  targets: Map<StageElement, string>;
  fn: (entries: unknown[], self: unknown) => void;
  self: unknown;
}

const FRAME_MS = 1000 / 60;
const DOUBLE_CLICK_MS = 400;

export class Stage extends StageTarget implements Engine {
  readonly document = new StageDocument();
  readonly sheets = new Sheets();
  readonly compositor = new Compositor();
  readonly host: Host;
  root!: Box;
  /** Time spent per phase of the last frame, in milliseconds. */
  readonly spent = { style: 0, layout: 0, paint: 0, frames: 0 };

  #timers: Timer[] = [];
  #nextId = 1;
  #raf = new Map<number, (now: number) => void>();
  #sheetsDirty = true;
  #laidOut = false;
  #resizes = new Set<Observer>();
  #intersections = new Set<Observer>();
  #mutations = new Set<{ el: StageElement; filter?: string[]; fn: (r: unknown[]) => void }>();
  #queries: { query: string; was: boolean; list: StageTarget & { matches: boolean } }[] = [];
  #lastFrame = -Infinity;
  #scrolled = new Set<StageElement>();
  needsFrame = true;

  constructor(host: Host) {
    super();
    this.host = host;
    this.document.engine = this;
    this.document.defaultView = this;
    this.document.build();
    this.document.attributeObservers.add((el, name) => {
      for (const m of this.#mutations)
        if (m.el === el && (!m.filter || m.filter.includes(name))) queueMicrotask(() => m.fn([]));
    });
  }

  get innerWidth(): number {
    return viewport.width;
  }
  get innerHeight(): number {
    return viewport.height;
  }
  get devicePixelRatio(): number {
    return viewport.dpr;
  }

  resize(width: number, height: number, dpr = 1): void {
    Object.assign(viewport, { width, height, dpr });
    this.compositor.resize(Math.round(width * dpr), Math.round(height * dpr));
    this.sheets.reindex();
    dirty.style = true;
    for (const q of this.#queries) {
      const is = mediaMatches(q.query);
      if (is === q.was) continue;
      q.was = q.list.matches = is;
      q.list.dispatchEvent(new StageEvent('change', { matches: is }));
    }
    this.dispatchEvent(new StageEvent('resize'));
  }

  // ------------------------------------------------------------ globals

  /** Puts a browser's globals in place, before Angular loads. */
  install(globals: Record<string, unknown>): void {
    const stage = this;
    class Resizes {
      #o: Observer;
      constructor(fn: Observer['fn']) {
        this.#o = { targets: new Map(), fn, self: this };
        stage.#resizes.add(this.#o);
      }
      observe(el: StageElement) {
        this.#o.targets.set(el, '');
        stage.#resizes.add(this.#o);
        stage.needsFrame = true;
      }
      unobserve(el: StageElement) {
        this.#o.targets.delete(el);
      }
      disconnect() {
        this.#o.targets.clear();
        stage.#resizes.delete(this.#o);
      }
    }
    class Intersections {
      #o: Observer;
      constructor(fn: Observer['fn']) {
        this.#o = { targets: new Map(), fn, self: this };
      }
      observe(el: StageElement) {
        this.#o.targets.set(el, '');
        stage.#intersections.add(this.#o);
        stage.needsFrame = true;
      }
      unobserve(el: StageElement) {
        this.#o.targets.delete(el);
      }
      disconnect() {
        this.#o.targets.clear();
        stage.#intersections.delete(this.#o);
      }
    }
    class Mutations {
      #fn: (r: unknown[]) => void;
      #mine: { el: StageElement; filter?: string[]; fn: (r: unknown[]) => void }[] = [];
      constructor(fn: (r: unknown[]) => void) {
        this.#fn = fn;
      }
      observe(el: StageElement, o: { attributeFilter?: string[] } = {}) {
        const m = { el, filter: o.attributeFilter, fn: this.#fn };
        this.#mine.push(m);
        stage.#mutations.add(m);
      }
      disconnect() {
        for (const m of this.#mine) stage.#mutations.delete(m);
      }
    }
    const put = (o: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(o)) {
        // Assigned where it can be: ahead-of-time engines only see a global change that way.
        try {
          globals[k] = v;
        } catch {}
        if (globals[k] !== v)
          Object.defineProperty(globals, k, { value: v, configurable: true, writable: true });
        if (!(k in this)) (this as Record<string, unknown>)[k] = v;
      }
    };
    put({
      window: this,
      self: globals,
      document: this.document,
      Node: StageNode,
      Element: StageElement,
      HTMLElement: StageElement,
      Text: StageText,
      Comment: StageComment,
      DocumentFragment: StageFragment,
      Document: StageDocument,
      EventTarget: StageTarget,
      HTMLCanvasElement: StageCanvas,
      HTMLInputElement: StageInput,
      HTMLTextAreaElement: StageInput,
      HTMLDialogElement: StageDialog,
      HTMLStyleElement: StageStyleElement,
      HTMLButtonElement: StageElement,
      Event: StageEvent,
      CustomEvent: StageEvent,
      MouseEvent: StageEvent,
      PointerEvent: StageEvent,
      KeyboardEvent: StageEvent,
      ResizeObserver: Resizes,
      IntersectionObserver: Intersections,
      MutationObserver: Mutations,
      setTimeout: (fn: Timer['fn'], ms = 0, ...args: unknown[]) => this.#timer(fn, ms, 0, args),
      setInterval: (fn: Timer['fn'], ms = 0, ...args: unknown[]) =>
        this.#timer(fn, ms, Math.max(4, ms), args),
      clearTimeout: (id: number) => this.#clear(id),
      clearInterval: (id: number) => this.#clear(id),
      requestAnimationFrame: (fn: (now: number) => void) => {
        this.#raf.set(++this.#nextId, fn);
        return this.#nextId;
      },
      cancelAnimationFrame: (id: number) => void this.#raf.delete(id),
      matchMedia: (query: string) => {
        const list = new StageTarget() as StageTarget & { matches: boolean; media: string };
        list.matches = mediaMatches(query);
        list.media = query;
        this.#queries.push({ query, was: list.matches, list });
        return list;
      },
      getComputedStyle: (el: StageElement) => {
        const cs = this.computed(el);
        return {
          getPropertyValue: (n: string) => (n.startsWith('--') ? cs.vars[n] : cs.p[n]) ?? '',
        };
      },
      navigator: { platform: 'Linux', userAgent: 'Stage', language: 'en-US', maxTouchPoints: 0 },
      location: { search: '', href: 'stage:///', pathname: '/', hash: '', origin: 'stage://' },
      history: { state: null, pushState() {}, replaceState() {} },
      performance: { now: () => this.host.now(), mark() {}, measure() {}, timeOrigin: 0 },
    });
  }

  #timer(fn: Timer['fn'], ms: number, every: number, args: unknown[]): number {
    const id = ++this.#nextId;
    this.#timers.push({ id, at: this.host.now() + Math.max(0, ms), every, fn, args });
    return id;
  }
  #clear(id: number): void {
    const i = this.#timers.findIndex((t) => t.id === id);
    if (i >= 0) this.#timers.splice(i, 1);
  }

  // ------------------------------------------------------------ frame loop

  /**
   * Runs one due task. The host drains microtasks after each call, and calls
   * again until this returns how long there is nothing to do, in milliseconds.
   */
  step(): number {
    const now = this.host.now();
    let next: Timer | undefined;
    for (const t of this.#timers) if (!next || t.at < next.at) next = t;
    if (next && next.at <= now) {
      if (next.every) next.at = now + next.every;
      else this.#clear(next.id);
      next.fn(...next.args);
      return 0;
    }
    const wants =
      this.#raf.size > 0 || dirty.style || dirty.moved.size > 0 || dirty.paint || this.needsFrame;
    const due = this.#lastFrame + FRAME_MS;
    if (wants && now >= due) {
      this.#lastFrame = now;
      this.frame(now);
      return 0;
    }
    return Math.max(0, Math.min(next ? next.at - now : Infinity, wants ? due - now : Infinity));
  }

  /** Called after each paint, for a test to look at it. */
  painted: (() => void) | null = null;
  /** True when a frame has put new pixels in the compositor since this was last read. */
  presented = false;

  frame(now: number): void {
    this.needsFrame = false;
    const callbacks = [...this.#raf.values()];
    this.#raf.clear();
    for (const fn of callbacks) fn(now);
    const scrolled = [...this.#scrolled];
    this.#scrolled.clear();
    for (const el of scrolled) el.dispatchEvent(new StageEvent('scroll'));
    this.flush();
    this.#observe();
    if (!dirty.paint) return;
    dirty.paint = false;
    const t = this.host.now();
    this.compositor.unit =
      length(this.document.documentElement.computed.vars['--rl-u'])?.at(0) ?? 3;
    this.compositor.paint(this.root, this.document.topLayer);
    this.painted?.();
    this.spent.paint = this.host.now() - t;
    this.spent.frames++;
    this.presented = true;
  }

  #observe(): void {
    for (const o of [...this.#resizes]) {
      const entries: unknown[] = [];
      for (const [el, was] of o.targets) {
        const m = this.metrics(el);
        const b = el.box as Box | null;
        const w = b ? b.w - b.extraW : 0;
        const h = b ? b.h - b.extraH : 0;
        const is = `${w}x${h}`;
        if (is === was) continue;
        o.targets.set(el, is);
        entries.push({
          target: el,
          contentRect: { width: w, height: h },
          contentBoxSize: [{ inlineSize: w, blockSize: h }],
          borderBoxSize: [{ inlineSize: m.rect.width, blockSize: m.rect.height }],
        });
      }
      if (entries.length) o.fn(entries, o.self);
    }
    for (const o of [...this.#intersections]) {
      const entries: unknown[] = [];
      for (const [el, was] of o.targets) {
        const b = el.box as Box | null;
        const seen =
          !!b &&
          b.ax < viewport.width &&
          b.ay < viewport.height &&
          b.ax + b.w > 0 &&
          b.ay + b.h > 0;
        if (String(seen) === was) continue;
        o.targets.set(el, String(seen));
        entries.push({ target: el, isIntersecting: seen });
      }
      if (entries.length) o.fn(entries, o.self);
    }
  }

  // ------------------------------------------------------------ style and layout

  sheetsChanged(): void {
    this.#sheetsDirty = true;
    dirty.style = true;
  }
  scrolled(el: StageElement): void {
    this.#scrolled.add(el);
    this.needsFrame = true;
  }

  /** False takes the long way for every change, for a test to compare with. */
  shortcuts = true;

  #move(): boolean {
    if (!this.shortcuts || dirty.style || !this.#laidOut || this.#sheetsDirty) return false;
    for (const el of dirty.moved) {
      const parent = el.parentElement;
      const box = el.box as Box | null;
      if (
        !box ||
        !parent?.computed ||
        !move(box, this.sheets.compute(el, parent.computed as Computed))
      )
        return false;
    }
    return true;
  }

  flush(): void {
    if (dirty.moved.size) {
      const t = this.host.now();
      const done = this.#move();
      dirty.moved.clear();
      if (done) {
        dirty.paint = true;
        this.spent.style = 0;
        this.spent.layout = this.host.now() - t;
        return;
      }
      dirty.style = true;
    }
    if (!dirty.style && this.#laidOut) return;
    dirty.style = false;
    this.#laidOut = true;
    const t0 = this.host.now();
    if (this.#sheetsDirty) {
      this.#sheetsDirty = false;
      const texts = this.document.head.children
        .filter((e) => e.localName === 'style')
        .map((e) => e.textContent);
      this.sheets.load(texts);
    }
    const walk = (el: StageElement, parent: Computed | null) => {
      const cs = this.sheets.compute(el, parent);
      el.computed = cs;
      if (cs.p['display'] === 'none') {
        el.box = null;
        for (const c of el.childNodes) if (c instanceof StageElement) this.#drop(c);
        return;
      }
      for (const c of el.childNodes) if (c instanceof StageElement) walk(c, cs);
    };
    walk(this.document.documentElement, null);
    const t1 = this.host.now();
    this.root = layoutTree(this.document.documentElement);
    this.spent.style = t1 - t0;
    this.spent.layout = this.host.now() - t1;
    dirty.paint = true;
  }
  #drop(el: StageElement): void {
    if (!el.computed && !el.box) return;
    el.computed = el.box = null;
    for (const c of el.childNodes) if (c instanceof StageElement) this.#drop(c);
  }

  computed(el: StageElement): Computed {
    this.flush();
    if (el.computed) return el.computed as Computed;
    const parent = el.parentElement;
    return this.sheets.compute(el, parent ? this.computed(parent) : null);
  }

  matches(el: StageElement, selector: string): boolean {
    return matchesText(el, selector);
  }

  metrics(el: StageElement) {
    this.flush();
    const b = el.box as Box | null;
    const x = b?.ax ?? 0,
      y = b?.ay ?? 0,
      w = b?.w ?? 0,
      h = b?.h ?? 0;
    const rect = { x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h };
    if (!b)
      return {
        rect,
        clientWidth: 0,
        clientHeight: 0,
        scrollWidth: 0,
        scrollHeight: 0,
        offsetTop: 0,
        offsetLeft: 0,
      };
    let holder = b.parent;
    while (holder && holder.position === 'static') holder = holder.parent;
    const root = el === this.document.documentElement;
    return {
      rect,
      clientWidth: root ? viewport.width : w - b.bor[1] - b.bor[3],
      clientHeight: root ? viewport.height : h - b.bor[0] - b.bor[2],
      scrollWidth: b.contentW,
      scrollHeight: b.contentH,
      offsetTop: y - (holder?.ay ?? 0) + (holder?.el?.scrollY ?? 0),
      offsetLeft: x - (holder?.ax ?? 0) + (holder?.el?.scrollX ?? 0),
    };
  }

  // ------------------------------------------------------------ input

  hitTest(x: number, y: number): StageElement | null {
    this.flush();
    if (dirty.paint) this.frame(this.host.now());
    const { order } = this.compositor;
    const modal = this.document.topLayer[this.document.topLayer.length - 1];
    for (let i = order.length - 1; i >= 0; i--) {
      const b = order[i];
      if (!b.el || b.p['pointer-events'] === 'none' || b.p['visibility'] === 'hidden') continue;
      if (x < b.ax || y < b.ay || x >= b.ax + b.w || y >= b.ay + b.h) continue;
      const c = clipOf(b);
      if (x < c[0] || y < c[1] || x >= c[2] || y >= c[3]) continue;
      return modal && !modal.contains(b.el) ? modal : b.el;
    }
    return modal ?? this.document.body;
  }

  #at = { x: 0, y: 0 };
  #down: StageElement | null = null;
  #lastClick = { at: -Infinity, target: null as StageElement | null };
  #buttons = 0;

  #mouse(
    type: string,
    target: StageElement,
    bubbles: boolean,
    extra: Record<string, unknown> = {},
  ): boolean {
    const { x, y } = this.#at;
    return target.dispatchEvent(
      new StageEvent(type, {
        bubbles,
        cancelable: true,
        clientX: x,
        clientY: y,
        pageX: x,
        pageY: y,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons: this.#buttons,
        detail: 1,
        view: this,
        ...this.modifiers,
        ...extra,
      }),
    );
  }
  modifiers: Modifiers = {};

  #chain(el: StageElement | null): Set<StageElement> {
    const out = new Set<StageElement>();
    for (let e = el; e; e = e.parentElement) out.add(e);
    return out;
  }

  pointerMove(x: number, y: number): StageElement {
    this.#at = { x, y };
    const over = this.document.pointerCapture ?? this.hitTest(x, y) ?? this.document.body;
    const now = this.#chain(over);
    const was = state.hover;
    const left = [...was].filter((e) => !now.has(e) && e.isConnected);
    const entered = [...now].filter((e) => !was.has(e)).reverse();
    if (left.length || entered.length) {
      state.hover = now;
      dirty.style = true;
      for (const e of left)
        for (const t of ['pointerleave', 'mouseleave']) this.#mouse(t, e, false);
      for (const e of entered)
        for (const t of ['pointerenter', 'mouseenter']) this.#mouse(t, e, false);
      if (entered[0]) this.#mouse('pointerover', over, true);
    }
    this.#mouse('pointermove', over, true, { button: -1 });
    this.#mouse('mousemove', over, true, { button: -1 });
    return over;
  }

  pointerDown(x: number, y: number, button = 0): void {
    this.document.keyboardMode = false;
    const target = this.pointerMove(x, y);
    this.#buttons = button === 2 ? 2 : 1;
    this.#down = target;
    state.active = this.#chain(target);
    dirty.style = true;
    this.#mouse('pointerdown', target, true, { button });
    if (this.#mouse('mousedown', target, true, { button })) {
      let f: StageElement | null = target;
      while (f && (f.disabled || (!f.hasAttribute('tabindex') && f.tabIndex < 0)))
        f = f.parentElement;
      this.document.setFocus(f, f instanceof StageInput);
    }
    if (button === 2) this.#mouse('contextmenu', target, true, { button });
  }

  pointerUp(x: number, y: number, button = 0): void {
    this.#at = { x, y };
    const captured = this.document.pointerCapture;
    const over = captured ?? this.hitTest(x, y) ?? this.document.body;
    this.#buttons = 0;
    state.active = new Set();
    dirty.style = true;
    this.#mouse('pointerup', over, true, { button });
    this.#mouse('mouseup', over, true, { button });
    this.document.pointerCapture = null;
    const down = this.#down;
    this.#down = null;
    if (button !== 0 || !down) return;
    const chain = this.#chain(over);
    let common: StageElement | null = down;
    while (common && !chain.has(common)) common = common.parentElement;
    if (!common || !common.isConnected) return;
    this.activate(common);
    const now = this.host.now();
    if (this.#lastClick.target === common && now - this.#lastClick.at < DOUBLE_CLICK_MS) {
      this.#mouse('dblclick', common, true);
      this.#lastClick.target = null;
    } else this.#lastClick = { at: now, target: common };
  }

  click(x: number, y: number): void {
    this.pointerDown(x, y);
    this.pointerUp(x, y);
  }

  /** A click, and what the element does by itself when nobody prevents it. */
  activate(el: StageElement): void {
    if (el.disabled || el.closest('button:disabled')) return;
    const box = el instanceof StageInput && /^(checkbox|radio)$/.test(el.type) ? el : null;
    const was = box?.checked;
    if (box) box.checked = box.type === 'radio' ? true : !box.checked;
    if (!this.#mouse('click', el, true)) {
      if (box) box.checked = !!was;
      return;
    }
    if (box) {
      if (box.checked !== was)
        for (const t of ['input', 'change'])
          box.dispatchEvent(new StageEvent(t, { bubbles: true }));
      return;
    }
    const label = el.closest('label');
    const control = label?.querySelector('input');
    if (control && !control.contains(el)) {
      control.focus({ focusVisible: false });
      this.activate(control);
      return;
    }
    const button = el.closest('button');
    if (button && (button.getAttribute('type') ?? 'submit') === 'submit') this.#submit(button);
  }
  #submit(from: StageElement): void {
    from
      .closest('form')
      ?.dispatchEvent(new StageEvent('submit', { bubbles: true, cancelable: true }));
  }

  wheel(x: number, y: number, dy: number, dx = 0): void {
    const target = this.hitTest(x, y);
    if (
      !target?.dispatchEvent(
        new StageEvent('wheel', {
          bubbles: true,
          cancelable: true,
          deltaY: dy,
          deltaX: dx,
          clientX: x,
          clientY: y,
        }),
      )
    )
      return;
    for (let e: StageElement | null = target; e; e = e.parentElement) {
      const b = e.box as Box | null;
      if (!b?.scrolls || !/auto|scroll/.test(`${b.p['overflow-y']}${b.p['overflow-x']}`)) continue;
      const was = e.scrollY;
      e.scrollBy({ top: dy, left: dx });
      if (e.scrollY !== was) return;
    }
  }

  keyDown(key: string, mods: Modifiers = {}, code = ''): void {
    this.modifiers = mods;
    this.document.keyboardMode = true;
    const target = this.document.activeElement ?? this.document.body;
    const go = target.dispatchEvent(
      new StageEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key,
        code,
        repeat: false,
        isComposing: false,
        ...mods,
      }),
    );
    if (!go) return;
    if (key === 'Tab') return this.#tab(mods.shiftKey ? -1 : 1);
    const modal = this.document.topLayer[this.document.topLayer.length - 1] as
      | StageDialog
      | undefined;
    if (key === 'Escape' && modal) {
      if (modal.dispatchEvent(new StageEvent('cancel', { cancelable: true }))) modal.close();
      return;
    }
    if (target instanceof StageInput) return this.#edit(target, key, mods);
    if ((key === 'Enter' || key === ' ') && /^(button|a)$/.test(target.localName))
      this.activate(target);
  }
  keyUp(key: string, mods: Modifiers = {}, code = ''): void {
    this.modifiers = mods;
    (this.document.activeElement ?? this.document.body).dispatchEvent(
      new StageEvent('keyup', { bubbles: true, cancelable: true, key, code, ...mods }),
    );
  }
  press(key: string, mods: Modifiers = {}): void {
    this.keyDown(key, mods);
    this.keyUp(key, mods);
  }

  #edit(f: StageInput, key: string, mods: Modifiers): void {
    if (/^(checkbox|radio)$/.test(f.type)) {
      if (key === ' ') this.activate(f);
      return;
    }
    if (f.type === 'range') {
      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[key];
      if (!by) return;
      f.value = String(
        Math.min(Number(f.max), Math.max(Number(f.min), Number(f.value) + by * Number(f.step))),
      );
      f.dispatchEvent(new StageEvent('input', { bubbles: true }));
      f.dispatchEvent(new StageEvent('change', { bubbles: true }));
      return;
    }
    const n = f.value.length;
    const { selectionStart: a, selectionEnd: b } = f;
    const all = mods.ctrlKey || mods.metaKey;
    if (key.length === 1 && !all) return f.type_(key);
    switch (key) {
      case 'a':
        return f.setSelectionRange(0, n);
      case 'Backspace':
        if (a === b) f.setSelectionRange(a - 1, b);
        return f.type_('');
      case 'Delete':
        if (a === b) f.setSelectionRange(a, b + 1);
        return f.type_('');
      case 'ArrowLeft':
        return f.setSelectionRange(a === b ? a - 1 : a, a === b ? a - 1 : a);
      case 'ArrowRight':
        return f.setSelectionRange(a === b ? b + 1 : b, a === b ? b + 1 : b);
      case 'Home':
        return f.setSelectionRange(0, 0);
      case 'End':
        return f.setSelectionRange(n, n);
      case 'Enter': {
        if (f.localName === 'textarea') return f.type_('\n');
        const form = f.closest('form');
        const button = form
          ?.querySelectorAll('button')
          .find((e) => (e.getAttribute('type') ?? 'submit') === 'submit');
        if (button) this.activate(button);
        else this.#submit(f);
      }
    }
  }

  #tab(by: number): void {
    this.flush();
    const scope =
      this.document.topLayer[this.document.topLayer.length - 1] ?? this.document.documentElement;
    const stops = scope
      .querySelectorAll('*')
      .filter((e) => e.tabIndex >= 0 && !e.disabled && e.box);
    if (!stops.length) return;
    const at = stops.indexOf(this.document.activeElement!);
    stops[(at + by + stops.length) % stops.length].focus({ focusVisible: true });
  }
}

export { preferences };
