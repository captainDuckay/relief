/* oxlint-disable */
/** The CSS Relief is written in: simple selectors, custom properties, calc() and OKLCH. */
import type { StageElement } from './dom.ts';

export type Props = Record<string, string>;
export interface Computed {
  /** Custom properties, resolved. Inherits through the prototype chain. */
  vars: Props;
  p: Props;
  before: Computed | null;
  /** Takes something from its parent that is not handed down by itself. */
  leans?: boolean;
  from?: From;
}
/** What a style was worked out from. */
interface From {
  rules: Rule[];
  before: Rule[];
  parent: Computed | null;
  inline: number;
  flags: string;
}

// ---------------------------------------------------------------- values

type Eval = (base: number) => number;
export interface Length {
  at: Eval;
  pct: boolean;
  unitless: boolean;
}

export const viewport = { width: 1280, height: 800, dpr: 1 };

const TOKEN =
  /\s*(?:([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)|([a-z-]+)\(|([a-z-]+)|([()+\-*/,]))/iy;

class ValueParser {
  readonly s: string;
  i = 0;
  pct = false;
  len = false;
  constructor(s: string) {
    this.s = s;
  }
  peek(): string {
    while (this.s[this.i] === ' ' || this.s[this.i] === '\n') this.i++;
    return this.s[this.i] ?? '';
  }
  eat(c: string): boolean {
    if (this.peek() !== c) return false;
    this.i++;
    return true;
  }
  sum(): Eval {
    let l = this.product();
    for (;;) {
      const c = this.peek();
      if (c !== '+' && c !== '-') return l;
      this.i++;
      const a = l;
      const b = this.product();
      l = c === '+' ? (n) => a(n) + b(n) : (n) => a(n) - b(n);
    }
  }
  product(): Eval {
    let l = this.unit();
    for (;;) {
      const c = this.peek();
      if (c !== '*' && c !== '/') return l;
      this.i++;
      const a = l;
      const b = this.unit();
      l = c === '*' ? (n) => a(n) * b(n) : (n) => a(n) / b(n);
    }
  }
  unit(): Eval {
    if (this.eat('(')) {
      const e = this.sum();
      if (!this.eat(')')) throw new Error(`calc: ${this.s}`);
      return e;
    }
    TOKEN.lastIndex = this.i;
    const m = TOKEN.exec(this.s);
    if (!m) throw new Error(`calc: ${this.s}`);
    this.i = TOKEN.lastIndex;
    if (m[1] !== undefined) {
      const v = Number(m[1]);
      switch (m[2]) {
        case '':
          return () => v;
        case 'px':
          this.len = true;
          return () => v;
        case '%':
          this.pct = this.len = true;
          return (n) => (v * n) / 100;
        case 'vh':
        case 'dvh':
        case 'svh':
          this.len = true;
          return () => (v * viewport.height) / 100;
        case 'vw':
        case 'dvw':
          this.len = true;
          return () => (v * viewport.width) / 100;
        case 'em':
        case 'rem':
          this.len = true;
          return () => v * 16;
        default:
          throw new Error(`unit ${m[2]}`);
      }
    }
    if (m[3] === undefined) throw new Error(`calc: ${this.s}`);
    const args: Eval[] = [];
    let mode = 'nearest';
    const word = /\s*(down|up|nearest|to-zero)\s*,/y;
    word.lastIndex = this.i;
    const strategy = word.exec(this.s);
    if (strategy) {
      mode = strategy[1];
      this.i = word.lastIndex;
    }
    do args.push(this.sum());
    while (this.eat(','));
    if (!this.eat(')')) throw new Error(`calc: ${this.s}`);
    const [a, b, c] = args;
    switch (m[3]) {
      case 'calc':
        return a;
      case 'min':
        return (n) => Math.min(...args.map((f) => f(n)));
      case 'max':
        return (n) => Math.max(...args.map((f) => f(n)));
      case 'clamp':
        return (n) => Math.max(a(n), Math.min(b(n), c(n)));
      case 'round': {
        const f = mode === 'down' ? Math.floor : mode === 'up' ? Math.ceil : Math.round;
        return (n) => {
          const step = b ? b(n) : 1;
          return f(a(n) / step + (mode === 'down' ? 1e-9 : 0)) * step;
        };
      }
      default:
        throw new Error(`function ${m[3]}`);
    }
  }
}

const lengths = new Map<string, Length | null>();
/** A length, or null for `auto`, `none` and anything that is not one. */
export function length(s: string | undefined): Length | null {
  if (s === undefined) return null;
  const known = lengths.get(s);
  if (known !== undefined) return known;
  let out: Length | null = null;
  if (/^[-+.\d]|\(/.test(s) && !s.startsWith('var')) {
    try {
      const p = new ValueParser(s);
      const at = p.sum();
      if (p.peek() === '') out = { at, pct: p.pct, unitless: !p.len };
    } catch {}
  }
  lengths.set(s, out);
  return out;
}
export const px = (s: string | undefined, base = 0): number => length(s)?.at(base) ?? 0;

/** Splits at the top level only, so `calc(a b) c` is two parts. */
export function split(s: string, by: ' ' | ','): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (!depth && (by === ',' ? c === ',' : c === ' ' || c === '\n')) {
      if (i > from) out.push(s.slice(from, i).trim());
      from = i + 1;
    }
  }
  if (from < s.length) out.push(s.slice(from).trim());
  return out.filter(Boolean);
}

function closing(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return i;
  }
  return s.length;
}

/** Replaces every var(); undefined when one has no value and no fallback. */
export function substitute(
  s: string,
  get: (name: string) => string | undefined,
): string | undefined {
  for (;;) {
    const at = s.indexOf('var(');
    if (at < 0) return s;
    const end = closing(s, at + 3);
    const inner = s.slice(at + 4, end);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    let v = get(name);
    if (v === undefined && comma >= 0) v = substitute(inner.slice(comma + 1).trim(), get);
    if (v === undefined) return undefined;
    s = s.slice(0, at) + v + s.slice(end + 1);
  }
}

export type Rgba = readonly [number, number, number, number];
export type Lab = readonly [number, number, number, number];
export interface Colour {
  rgba: Rgba;
  /** Set for OKLCH colours, whose gradients run through Oklab. */
  lab?: Lab;
}

const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export function labToRgb([L, a, b, alpha]: Lab): Rgba {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const to = (v: number) => 255 * Math.min(1, Math.max(0, gamma(Math.max(0, v))));
  return [
    to(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    to(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    to(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha,
  ];
}

const colours = new Map<string, Colour | null>();
export function colour(s: string | undefined, current?: string): Colour | null {
  if (!s) return null;
  if (s === 'currentColor' || s === 'currentcolor') return current ? colour(current) : null;
  const known = colours.get(s);
  if (known !== undefined) return known;
  let out: Colour | null = null;
  const hex = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (hex) {
    const h = hex[1].length < 6 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    out = { rgba: [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1] };
  } else if (s.startsWith('rgb')) {
    const v = s
      .slice(s.indexOf('(') + 1, -1)
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    out = { rgba: [v[0], v[1], v[2], v[3] ?? 1] };
  } else if (s.startsWith('oklch(')) {
    const v = split(s.slice(6, -1), ' ').map((t) => px(t));
    const h = (v[2] * Math.PI) / 180;
    const lab: Lab = [v[0], v[1] * Math.cos(h), v[1] * Math.sin(h), 1];
    out = { rgba: labToRgb(lab), lab };
  } else if (s.startsWith('color-mix(')) {
    out = colour(split(s.slice(10, -1), ',')[1]);
  } else if (s === 'transparent' || s === 'none') out = { rgba: [0, 0, 0, 0] };
  else if (s === 'black') out = { rgba: [0, 0, 0, 1] };
  else if (s === 'white') out = { rgba: [255, 255, 255, 1] };
  colours.set(s, out);
  return out;
}

// ---------------------------------------------------------------- selectors

type Test = (el: StageElement) => boolean;
interface Compound {
  tests: Test[];
  /** What the tests look at, in the words of `Sheets.reach`. */
  asks: string[];
  inner: Selector[];
  key: string;
  weight: number;
}
interface Selector {
  parts: Compound[];
  joins: string[];
  weight: number;
  pseudo: string;
}

export const state = { hover: new Set<StageElement>(), active: new Set<StageElement>() };

function sibling(el: StageElement, dir: 'previousSibling' | 'nextSibling', sameTag: boolean) {
  for (let n = el[dir]; n; n = n[dir])
    if (n.nodeType === 1 && (!sameTag || (n as StageElement).localName === el.localName)) return n;
  return null;
}

/** Pseudo-classes that ask for something under another name. `:place` is where it is among its siblings. */
const ASKS: Record<string, string> = {
  disabled: '[disabled',
  root: '',
  'first-child': ':place',
  'last-child': ':place',
  'first-of-type': ':place',
  'last-of-type': ':place',
};
const PSEUDO: Record<string, Test> = {
  hover: (e) => state.hover.has(e),
  active: (e) => state.active.has(e),
  focus: (e) => e.ownerDocument.activeElement === e,
  'focus-visible': (e) => e.ownerDocument.activeElement === e && e.ownerDocument.focusVisible,
  'focus-within': (e) => e.contains(e.ownerDocument.activeElement),
  empty: (e) => !e.childNodes.some((c) => c.nodeType === 1 || (c.nodeType === 3 && c.textContent)),
  root: (e) => e.localName === 'html',
  disabled: (e) => e.disabled,
  checked: (e) => !!(e as unknown as { checked?: boolean }).checked,
  'first-child': (e) => !sibling(e, 'previousSibling', false),
  'last-child': (e) => !sibling(e, 'nextSibling', false),
  'first-of-type': (e) => !sibling(e, 'previousSibling', true),
  'last-of-type': (e) => !sibling(e, 'nextSibling', true),
};

function attributeTest(body: string): Test {
  const m = /^([\w-]+)\s*(?:([~^$*|]?=)\s*["']?([^"']*)["']?)?$/.exec(body.trim());
  if (!m) return () => false;
  const [, name, op, value] = m;
  if (!op) return (e) => e.hasAttribute(name);
  return (e) => {
    const v = e.getAttribute(name);
    if (v === null) return false;
    if (op === '=') return v === value;
    if (op === '^=') return v.startsWith(value);
    if (op === '$=') return v.endsWith(value);
    if (op === '*=') return v.includes(value);
    return v.split(/\s+/).includes(value);
  };
}

function parseSelector(text: string): Selector | null {
  const parts: Compound[] = [];
  const joins: string[] = [];
  const fresh = (): Compound => ({ tests: [], asks: [], inner: [], key: '*', weight: 0 });
  let cur = fresh();
  let pseudo = '';
  let i = 0;
  const s = text.trim();
  const rank = (k: string) =>
    k === '*'
      ? 0
      : k[0] === '['
        ? k.startsWith('[_ng')
          ? 4
          : 2
        : k[0] === '.'
          ? 3
          : k[0] === '#'
            ? 5
            : 1;
  const add = (t: Test, w: number, key?: string) => {
    cur.tests.push(t);
    cur.weight += w;
    if (key && rank(key) > rank(cur.key)) cur.key = key;
  };
  while (i < s.length) {
    const rest = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^\s*([>+~])\s*|^\s+/.exec(rest))) {
      parts.push(cur);
      joins.push(m[1] ?? ' ');
      cur = fresh();
      i += m[0].length;
    } else if ((m = /^\*/.exec(rest))) i++;
    else if ((m = /^[a-z][\w-]*/i.exec(rest))) {
      const tag = m[0].toLowerCase();
      add((e) => e.localName === tag, 1, tag);
      i += m[0].length;
    } else if ((m = /^\.([\w-]+)/.exec(rest))) {
      const c = m[1];
      add((e) => e.classList.set.has(c), 100, `.${c}`);
      cur.asks.push(`.${c}`);
      i += m[0].length;
    } else if ((m = /^#([\w-]+)/.exec(rest))) {
      const id = m[1];
      add((e) => e.attrs.get('id') === id, 10000, `#${id}`);
      cur.asks.push('[id');
      i += m[0].length;
    } else if (rest[0] === '[') {
      const end = rest.indexOf(']');
      const body = rest.slice(1, end);
      const key = `[${/^[\w-]+/.exec(body)![0]}`;
      add(attributeTest(body), 100, key);
      cur.asks.push(key);
      i += end + 1;
    } else if ((m = /^::([\w-]+)/.exec(rest))) {
      pseudo = m[1];
      cur.weight++;
      i += m[0].length;
    } else if ((m = /^:(not|is|where)\(/.exec(rest))) {
      const end = closing(rest, m[0].length - 1);
      const inner = split(rest.slice(m[0].length, end), ',').map(parseSelector);
      if (inner.some((x) => !x)) return null;
      const any: Test = (e) => inner.some((x) => matches(e, x!));
      add(
        m[1] === 'not' ? (e) => !any(e) : any,
        m[1] === 'where' ? 0 : Math.max(...inner.map((x) => x!.weight)),
      );
      cur.inner.push(...(inner as Selector[]));
      i += end + 1;
    } else if ((m = /^:([\w-]+)/.exec(rest))) {
      const t = PSEUDO[m[1]];
      if (!t) return null;
      add(t, 100);
      cur.asks.push(ASKS[m[1]] ?? `:${m[1]}`);
      i += m[0].length;
    } else return null;
  }
  parts.push(cur);
  return { parts, joins, pseudo, weight: parts.reduce((n, p) => n + p.weight, 0) };
}

function compoundMatches(el: StageElement, c: Compound): boolean {
  for (const t of c.tests) if (!t(el)) return false;
  return true;
}

function matches(el: StageElement, sel: Selector, at = sel.parts.length - 1): boolean {
  if (!compoundMatches(el, sel.parts[at])) return false;
  if (at === 0) return true;
  switch (sel.joins[at - 1]) {
    case '>': {
      const p = el.parentElement;
      return !!p && matches(p, sel, at - 1);
    }
    case '+': {
      const p = el.previousElementSibling;
      return !!p && matches(p, sel, at - 1);
    }
    case '~':
      for (let p = el.previousElementSibling; p; p = p.previousElementSibling)
        if (matches(p, sel, at - 1)) return true;
      return false;
    default:
      for (let p = el.parentElement; p; p = p.parentElement)
        if (matches(p, sel, at - 1)) return true;
      return false;
  }
}

const parsed = new Map<string, Selector[]>();
export function matchesText(el: StageElement, text: string): boolean {
  let list = parsed.get(text);
  if (!list) {
    list = split(text, ',')
      .map(parseSelector)
      .filter((s): s is Selector => !!s);
    parsed.set(text, list);
  }
  return list.some((s) => matches(el, s));
}

// ---------------------------------------------------------------- sheets

interface Rule {
  sel: Selector;
  decls: [name: string, value: string, important: boolean][];
  order: number;
  media: string | null;
}

interface Sheet {
  rules: Rule[];
  initial: Props;
}

const SIDES = ['top', 'right', 'bottom', 'left'];
function box4(v: string): string[] {
  const p = split(v, ' ');
  return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]];
}

/** Longhands of the shorthands Relief uses. */
function expand(name: string, v: string): [string, string][] {
  switch (name) {
    case 'padding':
    case 'margin':
      return box4(v).map((x, i) => [`${name}-${SIDES[i]}`, x]);
    case 'inset':
      return box4(v).map((x, i) => [SIDES[i], x]);
    case 'margin-inline': {
      const [a, b] = split(v, ' ');
      return [
        ['margin-left', a],
        ['margin-right', b ?? a],
      ];
    }
    case 'gap': {
      const [r, c] = split(v, ' ');
      return [
        ['row-gap', r],
        ['column-gap', c ?? r],
      ];
    }
    case 'overflow': {
      const [x, y] = split(v, ' ');
      return [
        ['overflow-x', x],
        ['overflow-y', y ?? x],
      ];
    }
    case 'flex': {
      if (v === 'none')
        return [
          ['flex-grow', '0'],
          ['flex-shrink', '0'],
          ['flex-basis', 'auto'],
        ];
      if (v === 'auto')
        return [
          ['flex-grow', '1'],
          ['flex-shrink', '1'],
          ['flex-basis', 'auto'],
        ];
      const p = split(v, ' ');
      return [
        ['flex-grow', p[0]],
        ['flex-shrink', p[1] ?? '1'],
        ['flex-basis', p[2] ?? '0%'],
      ];
    }
    case 'background':
      return [
        ['background', v],
        ['background-attachment', 'scroll'],
      ];
    case 'place-items':
      return [
        ['align-items', v],
        ['justify-items', v],
      ];
    case 'grid-column':
    case 'grid-row':
      return [[name, v]];
    default:
      return [[name, v]];
  }
}

/** Whose style can be another one when something about an element changes. */
export interface Reach {
  self: boolean;
  /** Keys of what is in it, and of its later siblings and what is in those. */
  under: Set<string>;
  later: Set<string>;
}

function hasKey(el: StageElement, key: string): boolean {
  if (key === '*') return true;
  if (key[0] === '.') return el.classList.set.has(key.slice(1));
  if (key[0] === '#') return el.attrs.get('id') === key.slice(1);
  if (key[0] === '[') return el.hasAttribute(key.slice(1));
  return el.localName === key;
}
export function hasOneOf(el: StageElement, keys: Set<string>): boolean {
  for (const k of keys) if (hasKey(el, k)) return true;
  return false;
}

export class Sheets {
  #rules: Rule[] = [];
  #reach = new Map<string, Reach>();
  #index = new Map<string, Rule[]>();
  #texts: string[] = [];
  #parsed = new Map<string, Sheet>();
  readonly initial: Props = {};

  /**
   * Reads the sheets of the page. Gives the keys of the elements that rules came or went
   * for, or null when that can be any element.
   */
  load(texts: string[]): Set<string> | null {
    // Of two of the same, the last one is what counts.
    const lasting = (list: string[]) => new Set([...new Set([...list].reverse())].reverse());
    const was = lasting(this.#texts);
    this.#texts = texts;
    let all = was.size === 0;
    const keys = new Set<string>();
    const note = (text: string) => {
      const { rules, initial } = this.#parsed.get(text)!;
      for (const r of rules) keys.add(r.sel.parts[r.sel.parts.length - 1].key);
      if (Object.keys(initial).length) all = true;
    };
    for (const t of texts) {
      if (this.#parsed.has(t)) continue;
      const sheet: Sheet = { rules: [], initial: {} };
      this.#parse(t.replace(/\/\*[\s\S]*?\*\//g, ''), null, sheet);
      this.#parsed.set(t, sheet);
      Object.assign(this.initial, sheet.initial);
    }
    const is = lasting(texts);
    for (const t of is) if (!was.has(t)) note(t);
    for (const t of was) if (!is.has(t)) note(t);
    // The order decides between equals.
    const kept = [...is].filter((t) => was.has(t));
    if ([...was].filter((t) => is.has(t)).some((t, i) => t !== kept[i])) all = true;
    if (!keys.size && !all) return keys;
    this.#rules = [...is].flatMap((t) => this.#parsed.get(t)!.rules);
    this.#rules.forEach((r, i) => (r.order = i));
    this.reindex();
    return all ? null : keys;
  }

  #parse(css: string, media: string | null, into: Sheet): void {
    let i = 0;
    while (i < css.length) {
      const open = css.indexOf('{', i);
      if (open < 0) return;
      const semi = css.indexOf(';', i);
      if (semi >= 0 && semi < open && css.slice(i, semi).trim().startsWith('@')) {
        i = semi + 1;
        continue;
      }
      let depth = 1;
      let end = open + 1;
      while (depth && end < css.length) {
        if (css[end] === '{') depth++;
        else if (css[end] === '}') depth--;
        end++;
      }
      const head = css.slice(i, open).trim();
      const body = css.slice(open + 1, end - 1);
      i = end;
      if (head.startsWith('@media')) this.#parse(body, head.slice(6).trim(), into);
      else if (head.startsWith('@property')) {
        const init = /initial-value:\s*([^;]+)/.exec(body)?.[1].trim();
        if (init && init !== 'none') into.initial[head.slice(9).trim()] = init;
      } else if (!head.startsWith('@')) this.#rule(head, body, media, into);
    }
  }

  #rule(head: string, body: string, media: string | null, into: Sheet): void {
    const decls: Rule['decls'] = [];
    let depth = 0;
    let from = 0;
    const push = (d: string) => {
      const c = d.indexOf(':');
      if (c < 0) return;
      const name = d.slice(0, c).trim();
      let value = d
        .slice(c + 1)
        .trim()
        .replace(/\s+/g, ' ');
      const important = /!\s*important$/.test(value);
      if (important) value = value.replace(/\s*!\s*important$/, '');
      for (const [n, v] of name.startsWith('--') ? [[name, value]] : expand(name, value))
        decls.push([n, v, important]);
    };
    for (let i = 0; i < body.length; i++) {
      if (body[i] === '(') depth++;
      else if (body[i] === ')') depth--;
      else if (body[i] === ';' && !depth) {
        push(body.slice(from, i));
        from = i + 1;
      }
    }
    push(body.slice(from));
    for (const text of split(head, ',')) {
      const sel = parseSelector(text);
      if (sel) into.rules.push({ sel, decls, order: 0, media });
    }
  }

  reindex(): void {
    this.#index.clear();
    for (const r of this.#rules) {
      if (r.media && !mediaMatches(r.media)) continue;
      const key = r.sel.parts[r.sel.parts.length - 1].key;
      const list = this.#index.get(key);
      if (list) list.push(r);
      else this.#index.set(key, [r]);
    }
    this.#reach.clear();
    for (const list of this.#index.values())
      for (const r of list) this.#asks(r.sel, r.sel.parts[r.sel.parts.length - 1].key, 'self');
  }

  /** Notes what a selector looks at. `from` is where the elements it is about are, seen from this match. */
  #asks(sel: Selector, key: string, from: keyof Reach): void {
    const { parts, joins } = sel;
    parts.forEach((part, i) => {
      const next = joins[i] as string | undefined;
      const where =
        next === undefined ? from : next === '+' || next === '~' ? 'later' : ('under' as const);
      const note = (what: string) => {
        if (!what) return;
        let r = this.#reach.get(what);
        if (!r)
          this.#reach.set(what, (r = { self: false, under: new Set<string>(), later: new Set() }));
        if (where === 'self') r.self = true;
        else r[where].add(key);
      };
      for (const a of part.asks) note(a);
      if (joins[i - 1] === '+' || joins[i - 1] === '~') note(':place');
      for (const s of part.inner) this.#asks(s, key, where);
    });
  }
  reach(what: string): Reach | undefined {
    return this.#reach.get(what);
  }

  #collect(el: StageElement, pseudo: string): Rule[] {
    const out: Rule[] = [];
    const from = (key: string) => {
      const list = this.#index.get(key);
      if (list)
        for (const r of list) if (r.sel.pseudo === pseudo && matches(el, r.sel)) out.push(r);
    };
    from('*');
    from(el.localName);
    for (const c of el.classList.set) from(`.${c}`);
    for (const a of el.attrs.keys()) from(a === 'id' ? `#${el.attrs.get('id')}` : `[${a}`);
    if (el.attrs.has('id')) from('[id');
    return out.sort((a, b) => a.sel.weight - b.sel.weight || a.order - b.order);
  }

  /**
   * The style of an element. With the style it had, gives that same object back when
   * nothing in it changed; `rules` false says that the same rules still apply.
   */
  compute(
    el: StageElement,
    parent: Computed | null,
    was: Computed | null = null,
    rules = true,
  ): Computed {
    const old = was?.from;
    const from: From = {
      rules: old && !rules ? old.rules : this.#collect(el, ''),
      before: old && !rules ? old.before : this.#collect(el, 'before'),
      parent,
      inline: el.inline.version,
      flags: `${el.attrs.has('hidden')}${el.attrs.has('open')}`,
    };
    const same =
      old &&
      old.inline === from.inline &&
      old.flags === from.flags &&
      old.parent === parent &&
      sameRules(old.rules, from.rules);
    if (same && sameRules(old.before, from.before)) return was;
    let own = same
      ? { ...was, before: null }
      : this.#resolve(from.rules, el, parent, el.localName, was);
    if (from.before.length) {
      const before = this.#resolve(from.before, null, own, 'span', was?.before ?? null);
      if (before.p['content'] && before.p['content'] !== 'none')
        own.before = was?.before && sameStyle(was.before, before) ? was.before : before;
    }
    if (was && own.before === was.before && sameStyle(was, own)) own = was;
    own.from = from;
    return own;
  }

  #resolve(
    rules: Rule[],
    el: StageElement | null,
    parent: Computed | null,
    tag: string,
    was: Computed | null,
  ): Computed {
    let raw: Props = { ...UA[tag] };
    if (el?.attrs.has('hidden')) raw['display'] = 'none';
    if (tag === 'dialog' && !el!.attrs.has('open')) raw['display'] = 'none';
    const important: [string, string][] = [];
    const custom: Props = {};
    let hasCustom = false;
    const put = (n: string, v: string) => {
      if (n[0] === '-' && n[1] === '-') {
        custom[n] = v;
        hasCustom = true;
      } else if (n === 'all') raw = {};
      else raw[n] = v;
    };
    for (const r of rules)
      for (const [n, v, i] of r.decls) {
        if (i) important.push([n, v]);
        else put(n, v);
      }
    if (el)
      for (const [n, v] of el.inline.props)
        for (const [a, b] of n.startsWith('--') ? [[n, v]] : expand(n, v)) put(a, b);
    for (const [n, v] of important) put(n, v);

    const inherited = parent ? parent.vars : this.initial;
    let vars = inherited;
    if (hasCustom) {
      const mine: Props = Object.create(inherited) as Props;
      const busy = new Set<string>();
      const get = (n: string): string | undefined => {
        if (!Object.hasOwn(custom, n)) return inherited[n];
        if (Object.hasOwn(mine, n)) return mine[n];
        if (busy.has(n)) return undefined;
        busy.add(n);
        let v = custom[n] === 'inherit' ? inherited[n] : substitute(custom[n], get);
        if (v !== undefined && v.startsWith('calc(')) {
          const l = length(v);
          if (l && !l.pct) v = `${l.at(0)}${l.unitless ? '' : 'px'}`;
        }
        if (v !== undefined) mine[n] = v;
        return v;
      };
      for (const n in custom) get(n);
      vars =
        was && Object.getPrototypeOf(was.vars) === inherited && sameProps(was.vars, mine)
          ? was.vars
          : mine;
    }

    const p: Props = {};
    let leans = false;
    if (parent) for (const n of INHERITED) if (parent.p[n] !== undefined) p[n] = parent.p[n];
    for (const n in raw) {
      let v: string | undefined = raw[n];
      if (v.includes('var(')) v = substitute(v, (k) => vars[k]);
      if (v === undefined || v === 'unset' || v === 'initial') {
        if (v === 'initial') delete p[n];
        continue;
      }
      if (v === 'inherit') {
        v = parent?.p[n];
        leans = true;
      }
      if (v !== undefined) p[n] = v;
    }
    return { vars, p, before: null, leans };
  }
}

function sameRules(a: Rule[], b: Rule[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function sameProps(a: Props, b: Props): boolean {
  const names = Object.keys(b);
  if (Object.keys(a).length !== names.length) return false;
  for (const n of names) if (!Object.hasOwn(a, n) || a[n] !== b[n]) return false;
  return true;
}
const sameStyle = (a: Computed, b: Computed): boolean =>
  a.vars === b.vars && a.leans === b.leans && sameProps(a.p, b.p);

/** Whether what is in an element takes something else from it than before. */
export function handsDown(was: Computed, is: Computed): boolean {
  if (was.vars !== is.vars) return true;
  for (const n of INHERITED) if (was.p[n] !== is.p[n]) return true;
  return false;
}

const INHERITED = [
  'color',
  'visibility',
  'pointer-events',
  'cursor',
  'line-height',
  'white-space',
  'font-size',
  'text-align',
];

const block = { display: 'block' };
const none = { display: 'none' };
const margins = (v: string) => ({ display: 'block', 'margin-top': v, 'margin-bottom': v });
const control = { display: 'inline-block' };
const UA: Record<string, Props> = {
  html: block,
  body: block,
  div: block,
  section: block,
  header: block,
  footer: block,
  nav: block,
  main: block,
  article: block,
  form: block,
  li: block,
  dt: block,
  aside: block,
  fieldset: block,
  h1: margins('21.44px'),
  h2: margins('19.92px'),
  h3: margins('18.72px'),
  p: margins('16px'),
  dl: margins('16px'),
  dd: { display: 'block', 'margin-left': '40px' },
  ul: { ...margins('16px'), 'padding-left': '40px' },
  ol: { ...margins('16px'), 'padding-left': '40px' },
  head: none,
  style: none,
  script: none,
  link: none,
  title: none,
  meta: none,
  base: none,
  button: control,
  input: control,
  textarea: control,
  canvas: control,
  dialog: {
    display: 'block',
    position: 'fixed',
    top: '0px',
    bottom: '0px',
    left: '0px',
    right: '0px',
    width: 'fit-content',
    height: 'fit-content',
    'margin-top': 'auto',
    'margin-right': 'auto',
    'margin-bottom': 'auto',
    'margin-left': 'auto',
    background: 'white',
    color: 'black',
    'max-width': 'calc(100% - 38px)',
    'max-height': 'calc(100% - 38px)',
  },
};

export const preferences = { reducedMotion: true };

export function mediaMatches(query: string): boolean {
  return split(query, ',').some((q) =>
    q.split(/\band\b/).every((part) => {
      const m = /\(\s*([\w-]+)\s*(?::\s*([^)]+))?\)/.exec(part);
      if (!m) return !/print/.test(part);
      const [, name, value = ''] = m;
      switch (name) {
        case 'max-width':
          return viewport.width <= px(value);
        case 'min-width':
          return viewport.width >= px(value);
        case 'max-height':
          return viewport.height <= px(value);
        case 'prefers-reduced-motion':
          return preferences.reducedMotion;
        case 'pointer':
          return value.trim() === 'fine';
        case 'hover':
          return value.trim() === 'hover';
        case 'resolution':
          return parseFloat(value) === viewport.dpr;
        default:
          return false;
      }
    }),
  );
}
