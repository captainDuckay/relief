/* oxlint-disable */
/** Block, inline-block, flex, grid and absolute layout: as much of each as Relief's CSS asks for. */
import { Computed, Props, length, px, split, viewport } from './css.ts';
import { StageElement, StageText } from './dom.ts';

/** Metrics of the 16px system font, which only ever shows up as the strut of a line. */
const STRUT = { ascent: 15, descent: 3 };
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const T = 0,
  R = 1,
  B = 2,
  L = 3;

type Outer = 'block' | 'inline';
type Inner = 'flow' | 'flex' | 'grid' | 'inline' | 'text';

export class Box {
  readonly el: StageElement | null;
  cs: Computed;
  p: Props;
  outer: Outer = 'block';
  inner: Inner = 'flow';
  parent: Box | null = null;
  /** In-flow children, then the ones taken out of flow. */
  kids: Box[] = [];
  abs: Box[] = [];
  all: Box[] = [];
  text = '';
  // Border box, relative to the parent's border box.
  x = 0;
  y = 0;
  w = 0;
  h = 0;
  /** Border box, relative to the viewport. */
  ax = 0;
  ay = 0;
  sx = 0;
  sy = 0;
  pad = [0, 0, 0, 0];
  bor = [0, 0, 0, 0];
  mar = [0, 0, 0, 0];
  autoMar = [false, false, false, false];
  contentW = 0;
  contentH = 0;
  /** `contentH` by what is in flow alone, and the boxes out of flow that can add to it. */
  flowH = 0;
  held: Set<Box> | null = null;
  /** For a box out of flow: where it ends in the box that holds it, or nothing if that does not count. */
  low = -Infinity;
  /** The nearest box around it that boxes out of flow are placed in. */
  holder: Box | null = null;
  baseline: number | null = null;
  scrolls = false;
  clipX = false;
  clipY = false;
  shiftX = 0;
  shiftY = 0;
  #min = -1;
  #max = -1;
  #memo = '';

  constructor(el: StageElement | null, cs: Computed) {
    this.el = el;
    this.cs = cs;
    this.p = cs.p;
  }
  get position(): string {
    return this.p['position'] ?? 'static';
  }
  get outOfFlow(): boolean {
    return this.position === 'absolute' || this.position === 'fixed';
  }
  /** Set once the edges are known and take no share of the width around. */
  #edged = false;
  edges(cw: number): void {
    if (this.#edged) return;
    this.#edged = true;
    const p = this.p;
    const share = (v: string | undefined) => {
      const l = length(v);
      if (l?.pct) this.#edged = false;
      return l ? l.at(cw) : 0;
    };
    for (let i = 0; i < 4; i++) {
      const s = SIDES[i];
      this.pad[i] = share(p[`padding-${s}`]);
      const m = p[`margin-${s}`];
      this.autoMar[i] = m === 'auto';
      this.mar[i] = share(m);
      this.bor[i] =
        p['border'] && p['border'] !== '0' && p['border'] !== 'none'
          ? px(split(p['border'], ' ')[0])
          : 0;
    }
  }
  get extraW(): number {
    return this.pad[R] + this.pad[L] + this.bor[R] + this.bor[L];
  }
  get extraH(): number {
    return this.pad[T] + this.pad[B] + this.bor[T] + this.bor[B];
  }
  /** Border-box size from a CSS size, or null for auto and for percentages of nothing. */
  size(name: string, base: number | null, extra: number): number | null {
    const l = length(this.p[name]);
    if (!l || (l.pct && base === null)) return null;
    const v = l.at(base ?? 0);
    return this.p['box-sizing'] === 'border-box' ? Math.max(v, extra) : v + extra;
  }
  clampW(w: number, cw: number): number {
    const max = this.size('max-width', cw, this.extraW);
    if (max !== null) w = Math.min(w, max);
    return Math.max(w, this.size('min-width', cw, this.extraW) ?? 0);
  }
  clampH(h: number, ch: number | null): number {
    const max = this.size('max-height', ch, this.extraH);
    if (max !== null) h = Math.min(h, max);
    return Math.max(h, this.size('min-height', ch, this.extraH) ?? 0);
  }

  // ------------------------------------------------------------ intrinsic widths

  /** Border-box width at min-content or max-content. */
  intrinsic(max: boolean): number {
    const known = max ? this.#max : this.#min;
    if (known >= 0) return known;
    this.edges(0);
    let w: number;
    const l = length(this.p['width']);
    if (this.inner === 'text') w = max ? this.text.length * 7.5 : 0;
    else if (l && !l.pct) w = this.size('width', 0, this.extraW)!;
    else if (this.p['width'] === 'min-content') w = this.#content(false) + this.extraW;
    else w = this.#content(max) + this.extraW;
    const lim = (n: string) => {
      const m = length(this.p[n]);
      return m && !m.pct ? this.size(n, 0, this.extraW) : null;
    };
    const hi = lim('max-width');
    if (hi !== null) w = Math.min(w, hi);
    w = Math.max(w, lim('min-width') ?? 0);
    if (max) this.#max = w;
    else this.#min = w;
    return w;
  }
  outerIntrinsic(max: boolean): number {
    const w = this.intrinsic(max);
    return w + this.mar[L] + this.mar[R];
  }
  #content(max: boolean): number {
    const kids = this.kids;
    if (!kids.length) return 0;
    if (this.inner === 'flex') {
      const row = !this.p['flex-direction']?.startsWith('column');
      const each = kids.map((k) => k.outerIntrinsic(max));
      if (!row) return Math.max(...each);
      if (!max && this.p['flex-wrap'] === 'wrap') return Math.max(...each);
      return each.reduce((a, b) => a + b, 0) + px(this.p['column-gap']) * (kids.length - 1);
    }
    if (this.inner === 'grid') {
      const tracks = parseTracks(this.p['grid-template-columns'], 0, 0);
      const n = Math.max(1, tracks.length);
      const widths = new Array<number>(n).fill(0);
      const cells = placeGrid(kids, n);
      kids.forEach((k, i) => {
        const c = cells[i];
        if (c.span === 1) widths[c.col] = Math.max(widths[c.col], k.outerIntrinsic(max));
      });
      tracks.forEach((t, i) => {
        if (t.kind === 'px') widths[i] = t.v;
      });
      const flexed = tracks.filter((t) => t.kind === 'fr').length;
      if (flexed && tracks.length) {
        const widest = Math.max(
          0,
          ...tracks.map((t, i) =>
            t.kind === 'fr' && !t.zeroMin
              ? widths[i] / t.v
              : max && t.kind === 'fr'
                ? widths[i] / t.v
                : 0,
          ),
        );
        tracks.forEach((t, i) => {
          if (t.kind === 'fr') widths[i] = widest * t.v;
        });
      }
      return widths.reduce((a, b) => a + b, 0) + px(this.p['column-gap']) * (n - 1);
    }
    let widest = 0;
    let line = 0;
    for (const k of kids) {
      const w = k.outerIntrinsic(max);
      if (k.outer === 'inline') {
        line = max ? line + w : Math.max(line, w);
        widest = Math.max(widest, line);
      } else {
        line = 0;
        widest = Math.max(widest, w);
      }
    }
    return widest;
  }

  // ------------------------------------------------------------ layout

  /**
   * Sizes this box and places what is in it. `w` and `h` force the border
   * box; otherwise it takes its CSS size, fills the line (`fill`), or shrinks
   * to fit.
   */
  layout(cw: number, ch: number | null, o: { w?: number; h?: number; fill?: boolean }): void {
    const memo = `${cw}|${ch}|${o.w}|${o.h}|${o.fill}`;
    if (memo === this.#memo) return;
    this.#memo = memo;
    this.edges(cw);
    const p = this.p;
    this.clipX = p['overflow-x'] !== undefined && p['overflow-x'] !== 'visible';
    this.clipY = p['overflow-y'] !== undefined && p['overflow-y'] !== 'visible';
    this.scrolls = /auto|scroll|hidden/.test((p['overflow-y'] ?? '') + (p['overflow-x'] ?? ''));

    if (this.inner === 'text') {
      this.w = this.text.length * 7.5;
      this.h = STRUT.ascent + STRUT.descent;
      return;
    }
    let w = o.w ?? null;
    if (w === null) {
      const css = this.size('width', cw, this.extraW);
      if (css !== null) w = css;
      else if (p['width'] === 'min-content') w = this.intrinsic(false);
      else if (o.fill && p['width'] !== 'fit-content') w = cw - this.mar[L] - this.mar[R];
      else {
        const room = cw - this.mar[L] - this.mar[R];
        w = Math.min(Math.max(this.intrinsic(false), room), this.intrinsic(true));
      }
      w = this.clampW(w, cw);
    }
    this.w = Math.max(w, this.extraW);
    const definite =
      o.h ??
      (this.size('height', ch, this.extraH) !== null
        ? this.clampH(this.size('height', ch, this.extraH)!, ch)
        : null);
    const innerW = this.w - this.extraW;
    const innerH = definite === null ? null : Math.max(0, definite - this.extraH);
    this.baseline = null;
    const contentH =
      this.inner === 'flex'
        ? this.#flex(innerW, innerH, ch)
        : this.inner === 'grid'
          ? this.#grid(innerW, innerH)
          : this.#flow(innerW, innerH);
    this.h = definite ?? this.clampH(contentH + this.extraH, ch);
    this.contentH = Math.max(
      contentH + this.extraH - this.bor[T] - this.bor[B],
      this.h - this.bor[T] - this.bor[B],
    );
    this.flowH = this.contentH;
    this.contentW = this.w - this.bor[L] - this.bor[R];
    for (const k of this.kids) this.contentW = Math.max(this.contentW, k.x + k.w - this.bor[L]);
  }

  get left(): number {
    return this.pad[L] + this.bor[L];
  }
  get top(): number {
    return this.pad[T] + this.bor[T];
  }
  #still(k: Box, x: number, y: number): void {
    k.sx = x;
    k.sy = y;
  }

  #flow(w: number, h: number | null): number {
    let y = 0;
    let below = 0;
    let line: Box[] = [];
    const flush = () => {
      if (!line.length) return;
      y += below;
      below = 0;
      y += this.#lines(line, w, h, y);
      line = [];
    };
    for (const k of this.all) {
      if (k.outOfFlow) {
        flush();
        this.#still(k, this.left, this.top + y + below);
        continue;
      }
      if (k.outer === 'inline') {
        line.push(k);
        continue;
      }
      flush();
      k.layout(w, h, { fill: true });
      y += Math.max(below, k.mar[T]);
      let x = k.mar[L];
      const spare = w - k.w - k.mar[L] - k.mar[R];
      if (k.autoMar[L] && spare > 0) x += k.autoMar[R] ? spare / 2 : spare;
      k.x = this.left + x;
      k.y = this.top + y;
      if (k.baseline !== null) this.baseline = k.y + k.baseline;
      y += k.h;
      below = k.mar[B];
    }
    flush();
    return y + below;
  }

  #strut(): { up: number; down: number } {
    const lh = this.p['line-height'];
    const { ascent, descent } = STRUT;
    if (lh === undefined || lh === 'normal') return { up: ascent, down: descent };
    const l = length(lh);
    const size = l ? (l.unitless ? l.at(0) * 16 : l.at(16)) : ascent + descent;
    const lead = (size - (ascent + descent)) / 2;
    return { up: ascent + lead, down: descent + lead };
  }

  #lines(items: Box[], w: number, h: number | null, top: number): number {
    let y = 0;
    let i = 0;
    const strut = this.#strut();
    for (const k of items) k.layout(w, h, {});
    while (i < items.length) {
      const from = i;
      let used = 0;
      while (i < items.length) {
        const k = items[i];
        const need = k.w + k.mar[L] + k.mar[R];
        if (i > from && used + need > w + 0.01 && this.p['white-space'] !== 'nowrap') break;
        used += need;
        i++;
      }
      const line = items.slice(from, i);
      let up = strut.up;
      let down = strut.down;
      const boxes = line.filter((k) => k.inner !== 'text');
      const align = (k: Box) => k.p['vertical-align'] ?? 'baseline';
      for (const k of boxes) {
        const a = align(k);
        if (a === 'top') continue;
        const full = k.h + k.mar[T] + k.mar[B];
        // The middle of a box sits half an x-height above the baseline.
        const above = a === 'middle' ? full / 2 + 4 : k.mar[T] + (k.baseline ?? k.h + k.mar[B]);
        up = Math.max(up, above);
        down = Math.max(down, full - above);
      }
      let height = up + down;
      for (const k of boxes)
        if (align(k) === 'top') height = Math.max(height, k.h + k.mar[T] + k.mar[B]);
      let x = this.p['text-align'] === 'center' ? Math.max(0, (w - used) / 2) : 0;
      for (const k of line) {
        const a = align(k);
        const full = k.h + k.mar[T] + k.mar[B];
        const above = a === 'middle' ? full / 2 + 4 : k.mar[T] + (k.baseline ?? k.h + k.mar[B]);
        k.x = this.left + x + k.mar[L];
        k.y = this.top + top + y + k.mar[T] + (a === 'top' || k.inner === 'text' ? 0 : up - above);
        x += k.w + k.mar[L] + k.mar[R];
      }
      this.baseline = this.top + top + y + up;
      y += height;
    }
    return y;
  }

  #flex(w: number, h: number | null, _ch: number | null): number {
    const p = this.p;
    const col = !!p['flex-direction']?.startsWith('column');
    const gapMain = px(p[col ? 'row-gap' : 'column-gap'], w);
    const gapCross = px(p[col ? 'column-gap' : 'row-gap'], w);
    const wrap = p['flex-wrap'] === 'wrap';
    const room = col ? h : w;
    const [m0, m1, c0, c1] = col ? [T, B, L, R] : [L, R, T, B];
    interface Item {
      k: Box;
      base: number;
      main: number;
      min: number;
      grow: number;
      shrink: number;
      mm: number;
      cm: number;
      done: boolean;
    }
    const items: Item[] = this.kids.map((k) => {
      k.edges(w);
      const basis = length(p2(k, 'flex-basis'));
      const stretched = stretches(this, k) && !k.autoMar[c0] && !k.autoMar[c1];
      let base: number;
      let min = 0;
      const clips = p2(k, col ? 'overflow-y' : 'overflow-x');
      const visible = clips === undefined || clips === 'visible';
      if (col) {
        const css = k.size('height', h, k.extraH);
        const measured = () => {
          const kw = k.size('width', w, k.extraW);
          k.layout(
            w,
            h,
            stretched && kw === null && k.p['width'] === undefined
              ? { w: k.clampW(w - k.mar[L] - k.mar[R], w) }
              : {},
          );
          return k.h;
        };
        const auto = !basis || (basis.pct && h === null);
        base = !auto
          ? basis.at(h ?? 0) + (k.p['box-sizing'] === 'border-box' ? 0 : k.extraH)
          : (css ?? measured());
        const minCss = k.size('min-height', h, k.extraH);
        min =
          minCss ??
          (visible
            ? Math.min(
                css ?? Infinity,
                auto && css === null ? base : contentHeight(k, w, h, stretched),
              )
            : 0);
        const max = k.size('max-height', h, k.extraH);
        if (max !== null) base = Math.min(base, max);
      } else {
        const css = k.size('width', w, k.extraW);
        base = basis
          ? basis.at(w) + (k.p['box-sizing'] === 'border-box' ? 0 : k.extraW)
          : (css ?? k.intrinsic(true));
        k.edges(w);
        const minCss = k.size('min-width', w, k.extraW);
        min = minCss ?? (visible ? Math.min(css ?? Infinity, k.intrinsic(false)) : 0);
        k.edges(w);
        const max = k.size('max-width', w, k.extraW);
        if (max !== null) {
          base = Math.min(base, max);
          min = Math.min(min, max);
        }
      }
      base = Math.max(base, min);
      return {
        k,
        base,
        main: base,
        min,
        grow: Number(p2(k, 'flex-grow') ?? 0),
        shrink: Number(p2(k, 'flex-shrink') ?? 1),
        mm: k.mar[m0] + k.mar[m1],
        cm: k.mar[c0] + k.mar[c1],
        done: false,
      };
    });

    const lines: Item[][] = [];
    if (wrap && room !== null) {
      let line: Item[] = [];
      let used = 0;
      for (const it of items) {
        const need = it.base + it.mm + (line.length ? gapMain : 0);
        if (line.length && used + need > room + 0.01) {
          lines.push(line);
          line = [];
          used = 0;
        }
        used += it.base + it.mm + (line.length ? gapMain : 0);
        line.push(it);
      }
      if (line.length) lines.push(line);
    } else if (items.length) lines.push(items);

    let cross = 0;
    let longest = 0;
    const crossRoom = col ? w : h;
    const placed: { line: Item[]; size: number; at: number; free: number }[] = [];
    for (const line of lines) {
      const gaps = gapMain * (line.length - 1);
      const sum = () => line.reduce((n, it) => n + it.main + it.mm, 0) + gaps;
      if (room !== null) {
        let free = room - sum();
        const growing = free > 0;
        for (let pass = 0; pass < line.length + 1 && Math.abs(free) > 0.001; pass++) {
          const live = line.filter(
            (it) => !it.done && (growing ? it.grow : it.shrink * it.base) > 0,
          );
          const total = live.reduce((n, it) => n + (growing ? it.grow : it.shrink * it.base), 0);
          if (!total) break;
          const share = growing ? free / Math.max(1, total) : free / total;
          for (const it of live) {
            const to = it.main + share * (growing ? it.grow : it.shrink * it.base);
            it.main = Math.max(to, it.min);
            if (to < it.min) it.done = true;
          }
          free = room - sum();
        }
      }
      let size = 0;
      let up = 0;
      let down = 0;
      for (const it of line) {
        const { k } = it;
        if (col) {
          const css = k.size('width', w, k.extraW);
          const fill =
            stretches(this, k) &&
            css === null &&
            k.p['width'] === undefined &&
            !k.autoMar[L] &&
            !k.autoMar[R];
          const kw = fill ? k.clampW(w - it.cm, w) : undefined;
          k.layout(w, h, kw === undefined ? { h: it.main } : { w: kw, h: it.main });
          size = Math.max(size, k.w + it.cm);
        } else {
          k.layout(w, h, { w: it.main });
          size = Math.max(size, k.h + it.cm);
        }
        if (!col && alignment(this, k) === 'baseline') {
          const b = k.mar[T] + (k.baseline ?? k.h);
          up = Math.max(up, b);
          down = Math.max(down, k.h + it.cm - b);
        }
      }
      size = Math.max(size, up + down);
      if (lines.length === 1 && crossRoom !== null) size = crossRoom;
      const free = room === null ? 0 : room - sum();
      longest = Math.max(longest, sum());
      placed.push({ line, size, at: cross, free });
      cross += size + gapCross;
    }
    cross = Math.max(0, cross - gapCross);

    for (const { line, size, at, free } of placed) {
      const autos = line.reduce(
        (n, it) => n + (it.k.autoMar[m0] ? 1 : 0) + (it.k.autoMar[m1] ? 1 : 0),
        0,
      );
      const spare = Math.max(0, free);
      const just = (p['justify-content'] ?? 'flex-start').replace(/^safe /, '');
      let pos = 0;
      let between = gapMain;
      if (!autos) {
        if (just === 'center') pos = free / 2;
        else if (just === 'flex-end' || just === 'end') pos = free;
        else if (just === 'space-between' && line.length > 1) between += spare / (line.length - 1);
        else if (just === 'space-around') {
          pos = spare / line.length / 2;
          between += spare / line.length;
        }
      }
      for (const it of line) {
        const { k } = it;
        if (k.autoMar[m0] && autos) pos += spare / autos;
        let a = alignment(this, k);
        let safe = false;
        if (a.startsWith('safe ')) {
          safe = true;
          a = a.slice(5);
        }
        const have = size - it.cm - (col ? k.w : k.h);
        if (
          a === 'stretch' &&
          !col &&
          k.size('height', h, k.extraH) === null &&
          !k.autoMar[T] &&
          !k.autoMar[B] &&
          Math.abs(have) > 0.001
        )
          k.layout(w, h, { w: it.main, h: k.clampH(size - it.cm, h) });
        let off = 0;
        if (k.autoMar[c0] && k.autoMar[c1]) off = have / 2;
        else if (k.autoMar[c0]) off = have;
        else if (a === 'center') off = have / 2;
        else if (a === 'flex-end' || a === 'end') off = have;
        if (safe) off = Math.max(0, off);
        const main = pos + k.mar[m0];
        const crossAt = at + off + k.mar[c0];
        k.x = this.left + (col ? crossAt : main);
        k.y = this.top + (col ? main : crossAt);
        pos += it.main + it.mm + between;
        if (k.autoMar[m1] && autos) pos += spare / autos;
      }
    }
    const first = this.kids[0];
    if (first) this.baseline = first.y + (first.baseline ?? first.h);
    for (const k of this.abs) this.#still(k, this.left, this.top);
    return col ? (h ?? longest) : cross;
  }

  #grid(w: number, h: number | null): number {
    const p = this.p;
    const gx = px(p['column-gap'], w);
    const gy = px(p['row-gap'], w);
    let cols = parseTracks(p['grid-template-columns'], w, gx);
    if (!cols.length) cols = [{ kind: 'auto', v: 0, zeroMin: false }];
    const n = cols.length;
    const cells = placeGrid(this.kids, n);
    const widths = cols.map((t) => (t.kind === 'px' ? t.v : 0));
    this.kids.forEach((k, i) => {
      const c = cells[i];
      if (c.span !== 1) return;
      const t = cols[c.col];
      if (t.kind === 'auto') widths[c.col] = Math.max(widths[c.col], k.outerIntrinsic(true));
    });
    const free = w - gx * (n - 1) - widths.reduce((a, b) => a + b, 0);
    const fr = cols.reduce((s, t) => s + (t.kind === 'fr' ? t.v : 0), 0);
    if (fr) {
      const each = Math.max(0, free) / fr;
      cols.forEach((t, i) => {
        if (t.kind === 'fr') widths[i] = each * t.v;
      });
    } else {
      const autos = cols.filter((t) => t.kind === 'auto').length;
      if (autos && free > 0)
        cols.forEach((t, i) => t.kind === 'auto' && (widths[i] += free / autos));
    }
    const xs = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b + gx, 0));
    const spanW = (c: Cell) =>
      widths.slice(c.col, c.col + c.span).reduce((a, b) => a + b, 0) + gx * (c.span - 1);
    const rows = Math.max(0, ...cells.map((c) => c.row + 1));
    const heights = new Array<number>(rows).fill(0);
    const rowTracks = parseTracks(p['grid-template-rows'], h ?? 0, gy);
    this.kids.forEach((k, i) => {
      const c = cells[i];
      const cw = spanW(c);
      const ji = p['justify-items'] ?? 'stretch';
      k.layout(cw, null, ji === 'stretch' ? { fill: true } : {});
      const t = rowTracks[c.row];
      if (!(t?.kind === 'fr' && h !== null))
        heights[c.row] = Math.max(heights[c.row], k.h + k.mar[T] + k.mar[B]);
    });
    if (h !== null) {
      const left = h - gy * (rows - 1) - heights.reduce((a, b) => a + b, 0);
      const rfr = rowTracks.reduce((s, t) => s + (t.kind === 'fr' ? t.v : 0), 0);
      if (rfr)
        rowTracks.forEach(
          (t, i) => t.kind === 'fr' && i < rows && (heights[i] = Math.max(0, left) * (t.v / rfr)),
        );
      else if (left > 0 && rows) for (let i = 0; i < rows; i++) heights[i] += left / rows;
    }
    const ys = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b + gy, 0));
    this.kids.forEach((k, i) => {
      const c = cells[i];
      const cw = spanW(c);
      const rh = heights[c.row];
      const ji = p['justify-items'] ?? 'stretch';
      const ai = (k.p['align-self'] ?? p['align-items'] ?? 'stretch').replace('flex-', '');
      if (ai === 'stretch' && k.size('height', rh, k.extraH) === null)
        k.layout(
          cw,
          rh,
          ji === 'stretch'
            ? { fill: true, h: rh - k.mar[T] - k.mar[B] }
            : { h: rh - k.mar[T] - k.mar[B] },
        );
      const fx = cw - k.w - k.mar[L] - k.mar[R];
      const fy = rh - k.h - k.mar[T] - k.mar[B];
      k.x = this.left + xs[c.col] + k.mar[L] + (ji === 'center' ? fx / 2 : ji === 'end' ? fx : 0);
      k.y = this.top + ys[c.row] + k.mar[T] + (ai === 'center' ? fy / 2 : ai === 'end' ? fy : 0);
    });
    for (const k of this.abs) this.#still(k, this.left, this.top);
    return heights.reduce((a, b) => a + b, 0) + gy * Math.max(0, rows - 1);
  }
}

const p2 = (k: Box, n: string): string | undefined => k.p[n];
const alignment = (c: Box, k: Box): string => k.p['align-self'] ?? c.p['align-items'] ?? 'stretch';
const stretches = (c: Box, k: Box): boolean => alignment(c, k) === 'stretch';
function contentHeight(k: Box, w: number, h: number | null, stretched: boolean): number {
  k.layout(w, h, stretched ? { fill: true } : {});
  return k.h;
}

interface Track {
  kind: 'px' | 'fr' | 'auto';
  v: number;
  zeroMin: boolean;
}
interface Cell {
  row: number;
  col: number;
  span: number;
}

function parseTracks(s: string | undefined, room: number, gap: number): Track[] {
  if (!s || s === 'none') return [];
  const out: Track[] = [];
  const one = (t: string): Track => {
    if (t.startsWith('minmax(')) {
      const [a, b] = split(t.slice(7, -1), ',');
      const hi = one(b);
      return { ...hi, zeroMin: a === '0' || a === '0px' };
    }
    if (t.endsWith('fr') && !t.includes('('))
      return { kind: 'fr', v: Number(t.slice(0, -2)), zeroMin: false };
    const l = length(t);
    return l
      ? { kind: 'px', v: l.at(room), zeroMin: false }
      : { kind: 'auto', v: 0, zeroMin: false };
  };
  for (const t of split(s, ' ')) {
    if (!t.startsWith('repeat(')) {
      out.push(one(t));
      continue;
    }
    const inner = t.slice(7, -1);
    const comma = split(inner, ',');
    const body = inner.slice(inner.indexOf(',') + 1).trim();
    let count = Number(comma[0]);
    if (Number.isNaN(count)) {
      const least = px(split(body.slice(7, -1), ',')[0], room);
      count = room ? Math.max(1, Math.floor((room + gap) / (least + gap))) : 1;
    }
    for (let i = 0; i < count; i++) out.push(one(body));
  }
  return out;
}

function placeGrid(kids: Box[], n: number): Cell[] {
  const taken = new Set<string>();
  const cells: Cell[] = kids.map(() => ({ row: -1, col: -1, span: 1 }));
  const claim = (c: Cell) => {
    for (let i = 0; i < c.span; i++) taken.add(`${c.row}/${c.col + i}`);
  };
  kids.forEach((k, i) => {
    const gc = k.p['grid-column'];
    const gr = k.p['grid-row'];
    const c = cells[i];
    if (gc) {
      const [a, b] = gc.split('/').map((v) => Number(v));
      c.col = a - 1;
      c.span = b === undefined ? 1 : (b < 0 ? n + 1 + b + 1 : b) - a;
    }
    if (gr) c.row = Number(gr) - 1;
    if (gc && gr) claim(c);
  });
  let row = 0;
  let col = 0;
  for (const c of cells) {
    if (c.row >= 0 && c.col >= 0) continue;
    for (;;) {
      if (c.col >= 0 && col !== c.col) {
        if (col > c.col) row++;
        col = c.col;
      }
      if (col + c.span > n) {
        row++;
        col = 0;
        continue;
      }
      if (!taken.has(`${row}/${col}`)) break;
      col++;
    }
    c.row = row;
    c.col = col;
    claim(c);
    col += c.span;
  }
  return cells;
}

// ---------------------------------------------------------------- box tree

const DISPLAY: Record<string, [Outer, Inner]> = {
  block: ['block', 'flow'],
  'inline-block': ['inline', 'flow'],
  flex: ['block', 'flex'],
  'inline-flex': ['inline', 'flex'],
  grid: ['block', 'grid'],
  inline: ['inline', 'inline'],
  'list-item': ['block', 'flow'],
};

/** Builds the boxes of an element's children into `into`, looking through `display: contents`. */
function buildKids(el: StageElement, into: Box): void {
  if (el.computed.before) addBox(new Box(null, el.computed.before), into);
  for (const n of el.childNodes) {
    if (n instanceof StageText) {
      if (n.data.trim() && into.inner !== 'flex') {
        const t = new Box(null, {
          vars: into.cs.vars,
          p: { color: into.p['color'] },
          before: null,
        });
        t.inner = 'text';
        t.outer = 'inline';
        t.text = n.data.trim();
        t.parent = into;
        into.all.push(t);
        into.kids.push(t);
      }
    } else if (n instanceof StageElement) buildBox(n, into);
  }
}

function addBox(b: Box, parent: Box): void {
  shape(b, parent);
  parent.all.push(b);
  (b.outOfFlow ? parent.abs : parent.kids).push(b);
}
function shape(b: Box, parent: Box): void {
  const d = b.p['display'] ?? 'inline';
  [b.outer, b.inner] = DISPLAY[d] ?? DISPLAY['block'];
  if (b.outOfFlow || parent.inner === 'flex' || parent.inner === 'grid') {
    b.outer = 'block';
    if (b.inner === 'inline') b.inner = 'flow';
  }
  if (b.inner === 'inline') b.inner = 'flow';
  b.parent = parent;
}

function buildBox(el: StageElement, parent: Box): void {
  el.box = null;
  el.laid = el.computed;
  if (!el.computed) return;
  const d = el.computed.p['display'];
  if (d === 'none') return;
  if (d === 'contents') {
    buildKids(el, parent);
    return;
  }
  const b = new Box(el, el.computed);
  addBox(b, parent);
  el.box = b;
  buildKids(el, b);
}

export function layoutTree(html: StageElement): Box {
  const root = new Box(null, {
    vars: html.computed.vars,
    p: { display: 'block', position: 'relative' },
    before: null,
  });
  buildBox(html, root);
  root.layout(viewport.width, viewport.height, { w: viewport.width, h: viewport.height });
  scrollable.set(root, new Set());
  settle(root, 0, 0, root, root);
  for (const b of scrollable.get(root)!) reach(b);
  return root;
}

/** What paints differently, but never takes another place. */
const PAINT = new Set([
  'color',
  'background',
  'background-attachment',
  'background-clip',
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'border-radius',
  'box-shadow',
  'clip-path',
  'cursor',
  'filter',
  'image-rendering',
  'mix-blend-mode',
  'opacity',
  'outline',
  'outline-offset',
  'pointer-events',
  'touch-action',
  'transform',
  'transform-origin',
  'transition',
  'user-select',
  'visibility',
  'will-change',
  'z-index',
]);
const PLACE = new Set(['left', 'top', 'translate']);
/** The most that a change of style can do: nothing to the layout, move a box, or anything. */
function effect(was: Computed, is: Computed): 'paint' | 'place' | 'layout' {
  if (!was.before !== !is.before) return 'layout';
  if (was.before && is.before && was.before !== is.before)
    if (effect(was.before, is.before) !== 'paint') return 'layout';
  let most: 'paint' | 'place' = 'paint';
  if (was.p === is.p) return most;
  for (const names of [was.p, is.p])
    for (const n in names) {
      if (was.p[n] === is.p[n] || PAINT.has(n)) continue;
      if (!PLACE.has(n)) return 'layout';
      most = 'place';
    }
  return most;
}

/** Hands a box a style that takes no other place. */
function dress(el: StageElement): void {
  const was = el.laid as Computed;
  const is = el.computed as Computed;
  el.laid = is;
  const own = el.box as Box | null;
  if (own) {
    own.cs = is;
    own.p = is.p;
  }
  let into = own;
  for (let e = el.parentElement; !into && e; e = e.parentElement) into = e.box as Box | null;
  for (const k of into?.all ?? []) {
    if (k.el) continue;
    if (was.before && k.cs === was.before) {
      k.cs = is.before!;
      k.p = k.cs.p;
    } else if (own && k.inner === 'text') {
      k.cs = { vars: is.vars, p: { color: is.p['color'] }, before: null };
      k.p = k.cs.p;
    }
  }
}

const relative = (p: Props, b: Box): [number, number] => {
  const l = length(p['left']);
  const r = length(p['right']);
  const t = length(p['top']);
  const bo = length(p['bottom']);
  return [l ? l.at(b.w) : r ? -r.at(b.w) : 0, t ? t.at(b.h) : bo ? -bo.at(b.h) : 0];
};
const translated = (p: Props, b: Box): [number, number] => {
  if (!p['translate'] || p['translate'] === 'none') return [0, 0];
  const [x, y] = split(p['translate'], ' ');
  return [px(x, b.w), px(y, b.h)];
};

/** Whether a fixed box in it stands where it would have in flow, on one axis or both. */
function loose(b: Box): boolean {
  const auto = (k: Box, n: string) => !length(k.p[n]);
  return (
    b.abs.some(
      (k) =>
        k.position === 'fixed' &&
        ((auto(k, 'left') && auto(k, 'right')) || (auto(k, 'top') && auto(k, 'bottom'))),
    ) || b.all.some(loose)
  );
}

/** Moves a box with all that is in it. False when that could change more than where it is. */
function move(b: Box, was: Props, is: Props, root: Box): boolean {
  if (b.position === 'static' || loose(b)) return false;
  const from = translated(was, b);
  const to = translated(is, b);
  let x = to[0] - from[0];
  let y = to[1] - from[1];
  if (b.position === 'relative') {
    const [x0, y0] = relative(was, b.parent!);
    const [x1, y1] = relative(is, b.parent!);
    x += x1 - x0;
    y += y1 - y0;
  } else if (b.outOfFlow) {
    const by = [0, 0];
    for (const [i, side, other] of [
      [0, 'left', 'right'],
      [1, 'top', 'bottom'],
    ] as const) {
      if (was[side] === is[side]) continue;
      const l0 = length(was[side]);
      const l1 = length(is[side]);
      if (!l0 || !l1 || l0.pct || l1.pct || length(is[other])) return false;
      by[i] = l1.at(0) - l0.at(0);
    }
    if (by[0] && b.size('width', 0, b.extraW) === null) return false;
    x += by[0];
    y += by[1];
    if (by[1] && b.low > -Infinity) {
      b.low += by[1];
      hold(b.position === 'fixed' ? root : b.holder!);
    }
  }
  const shift = (k: Box) => {
    k.ax += x;
    k.ay += y;
    for (const c of k.kids) shift(c);
    for (const c of k.abs) if (c.position !== 'fixed') shift(c);
  };
  if (x || y) shift(b);
  return true;
}

function hold(c: Box): void {
  c.contentH = c.flowH;
  for (const k of c.held ?? []) c.contentH = Math.max(c.contentH, k.low);
}

/** Lays out a box out of flow again, and all that is in it. Nothing around it can notice. */
function redo(old: Box, root: Box): void {
  const parent = old.parent!;
  const at = parent.all.indexOf(old);
  const { sx, sy } = old;
  detach(old, root);
  insert(old.el!, parent, at, sx, sy, root);
}

/** Takes a box out of flow away, with all that is in it. */
function detach(b: Box, root: Box): void {
  const scrolls = scrollable.get(root)!;
  const forget = (k: Box) => {
    scrolls.delete(k);
    root.held?.delete(k);
    for (const c of k.all) forget(c);
  };
  forget(b);
  for (const list of [b.parent!.all, b.parent!.abs]) {
    const i = list.indexOf(b);
    if (i >= 0) list.splice(i, 1);
  }
  b.holder!.held?.delete(b);
  hold(root);
  if (b.holder !== root) hold(b.holder!);
}

/** Lays out a box out of flow, and all that is in it, as number `at` of what is in `parent`. */
function insert(el: StageElement, parent: Box, at: number, x: number, y: number, root: Box): void {
  const b = new Box(el, el.computed);
  shape(b, parent);
  b.sx = x;
  b.sy = y;
  parent.abs.splice(parent.all.slice(0, at).filter((k) => k.outOfFlow).length, 0, b);
  parent.all.splice(at, 0, b);
  el.box = b;
  el.laid = el.computed;
  buildKids(el, b);
  const holds = parent.position !== 'static' || parent === root;
  place(b, parent, holds ? parent : parent.holder!, root);
}

/** Whether there are lines in a box, which a box out of flow would break in two. */
const lined = (b: Box): boolean => b.inner === 'flow' && b.kids.some((k) => k.outer === 'inline');
const isNew = (el: StageElement): boolean => !el.laid || el.laid.p['display'] === 'none';

/** Puts an element that was not shown in the tree. False when what is around it can notice. */
function attach(el: StageElement, root: Box): boolean {
  const { position, display } = el.computed.p;
  if (display === 'none') {
    el.box = null;
    el.laid = el.computed;
    return true;
  }
  if (display === 'contents' || (position !== 'absolute' && position !== 'fixed')) return false;
  const parent = el.parentElement?.box as Box | null;
  if (!parent || lined(parent)) return false;
  let at = parent.all[0] && parent.all[0].cs === el.parentElement!.laid.before ? 1 : 0;
  for (let n = el.previousSibling; n; n = n.previousSibling) {
    if (n instanceof StageText && n.data.trim()) return false;
    if (!(n instanceof StageElement)) continue;
    if (n.computed?.p['display'] === 'contents' || n.laid?.p['display'] === 'contents')
      return false;
    const i = n.box ? parent.all.indexOf(n.box) : -1;
    if (i < 0) continue;
    at = i + 1;
    break;
  }
  let y = parent.top;
  if (parent.inner === 'flow')
    for (let i = at - 1; i >= 0; i--) {
      const k = parent.all[i];
      if (k.outOfFlow) continue;
      y = k.y + k.h + k.mar[B];
      break;
    }
  insert(el, parent, at, parent.left, y, root);
  return true;
}

/**
 * Brings a tree up to date with the styles of `changed`, with what came and went in `inside`,
 * and without the boxes that are `gone`. False when only a new tree will do.
 */
export function relayout(
  root: Box,
  gone: Box[],
  changed: Set<StageElement>,
  inside: Set<StageElement>,
): boolean {
  const again = new Set<Box>();
  for (const b of gone) {
    if (lined(b.parent!)) inside.add(b.parent!.el!);
    detach(b, root);
  }
  /** Finds the nearest box out of flow around an element, which keeps the change to itself. */
  const within = (el: StageElement | null): boolean => {
    for (let e = el; e; e = e.parentElement) {
      const b = e.box as Box | null;
      if (!b?.outOfFlow) continue;
      // It has to have a box of its own still, that is out of flow in the same way.
      const { position, display } = e.computed.p;
      if (position !== b.position || display === 'contents' || display === 'none') continue;
      again.add(b);
      return true;
    }
    return false;
  };
  const rest: StageElement[] = [];
  for (const el of inside) {
    if (!el.isConnected || !el.computed || el.computed.p['display'] === 'none') continue;
    if (!within(el)) return false;
  }
  for (const el of changed) {
    if (el.laid === el.computed || !el.isConnected) continue;
    if (!el.computed) continue;
    if (isNew(el)) {
      // With what it is in, or else into that.
      const { parentElement } = el;
      if (parentElement && isNew(parentElement)) continue;
      if (!attach(el, root) && !within(parentElement)) return false;
    } else if (el.computed.p['display'] === 'none') {
      const b = el.box as Box | null;
      if (b?.outOfFlow && !lined(b.parent!)) {
        detach(b, root);
        el.box = null;
        el.laid = el.computed;
      } else if (!within(el.parentElement)) return false;
    } else if (effect(el.laid, el.computed) === 'layout') {
      if (!within(el)) return false;
    } else rest.push(el);
  }
  for (const b of again) {
    let inner = false;
    for (let a = b.parent; a && !inner; a = a.parent) inner = again.has(a);
    if (!inner) redo(b, root);
  }
  for (const el of rest) {
    if (el.laid === el.computed) continue;
    const b = el.box as Box | null;
    const was = el.laid as Computed;
    if (b && effect(was, el.computed) === 'place' && !move(b, was.p, el.computed.p, root))
      return false;
    dress(el);
  }
  const scrolls = scrollable.get(root)!;
  for (const b of scrolls) hold(b);
  for (const b of scrolls) reach(b);
  return true;
}

/** The boxes that can scroll, by the root of their tree. */
const scrollable = new WeakMap<Box, Set<Box>>();
const litBottom = new WeakMap<object, number>();
/** What a scrolling box can scroll to: its descendants, and the shadows their tiles throw. */
function reach(b: Box): void {
  const top = b.ay + b.bor[T] - (b.el?.scrollY ?? 0);
  const visit = (k: Box) => {
    let bottom = k.ay + k.h;
    const t = k.el?.tiles;
    if (t) {
      let rows = litBottom.get(t.bitmap);
      if (rows === undefined) {
        const { data, width } = t.bitmap as { data: Uint8Array; width: number };
        let i = data.length - 1;
        while (i >= 0 && !data[i]) i--;
        litBottom.set(t.bitmap, (rows = i < 0 ? 0 : Math.floor(i / width) + 1));
      }
      if (rows)
        bottom = Math.max(bottom, k.ay + rows * t.geo.cssTile + t.geo.margin / t.geo.deviceScale);
    }
    b.contentH = Math.max(b.contentH, bottom - top);
    if (!k.clipY) for (const c of k.all) if (c.position !== 'fixed') visit(c);
  };
  for (const k of b.all) if (k.position !== 'fixed') visit(k);
}

/** Turns relative positions into viewport ones, and lays out what is out of flow on the way down. */
function settle(b: Box, ax: number, ay: number, holder: Box, root: Box): void {
  b.ax = ax;
  b.ay = ay;
  const p = b.p;
  const by = translated(p, b);
  b.ax += by[0];
  b.ay += by[1];
  const holds = b.position !== 'static' || b === root;
  const cb = holds ? b : holder;
  b.holder = holder;
  if (b.el && b.scrolls) scrollable.get(root)!.add(b);
  const sx = b.el && b.scrolls ? b.el.scrollX : 0;
  const sy = b.el && b.scrolls ? b.el.scrollY : 0;
  for (const k of b.kids) {
    const [dx, dy] = k.position === 'relative' ? relative(k.p, b) : [0, 0];
    settle(k, b.ax + k.x + dx - sx, b.ay + k.y + dy - sy, cb, root);
  }
  for (const k of b.abs) place(k, b, cb, root);
}

/** Sizes and places a box out of flow. `b` is what it stands in, `cb` what an absolute box is placed in. */
function place(k: Box, b: Box, cb: Box, root: Box): void {
  const sx = b.el && b.scrolls ? b.el.scrollX : 0;
  const sy = b.el && b.scrolls ? b.el.scrollY : 0;
  const c = k.position === 'fixed' ? root : cb;
  const cw = c.w - c.bor[L] - c.bor[R];
  const ch = c.h - c.bor[T] - c.bor[B];
  k.edges(cw);
  const at = (n: string, base: number) => length(k.p[n])?.at(base) ?? null;
  const l = at('left', cw),
    r = at('right', cw),
    t = at('top', ch),
    bo = at('bottom', ch);
  const o: { w?: number; h?: number } = {};
  const cssW = k.size('width', cw, k.extraW);
  const cssH = k.size('height', ch, k.extraH);
  if (cssW === null && l !== null && r !== null && k.p['width'] === undefined)
    o.w = k.clampW(cw - l - r - k.mar[L] - k.mar[R], cw);
  if (cssH === null && t !== null && bo !== null && k.p['height'] === undefined)
    o.h = k.clampH(ch - t - bo - k.mar[T] - k.mar[B], ch);
  k.layout(cw - (l ?? 0) - (r ?? 0), ch, o);
  if (cssW !== null) {
    // Percentages count from the containing block, not from what the insets leave.
    k.layout(cw, ch, { ...o, w: k.clampW(cssW, cw) });
  }
  const scrollX = c.el && c.scrolls && c !== root ? c.el.scrollX : 0;
  const scrollY = c.el && c.scrolls && c !== root ? c.el.scrollY : 0;
  let x: number;
  let y: number;
  if (l !== null && r !== null && k.autoMar[L] && k.autoMar[R])
    x = l + Math.max(0, (cw - l - r - k.w) / 2);
  else if (l !== null) x = l + k.mar[L];
  else if (r !== null) x = cw - r - k.w - k.mar[R];
  else x = b.ax + k.sx - sx + scrollX - c.ax - c.bor[L] + k.mar[L];
  if (t !== null && bo !== null && k.autoMar[T] && k.autoMar[B])
    y = t + Math.max(0, (ch - t - bo - k.h) / 2);
  else if (t !== null) y = t + k.mar[T];
  else if (bo !== null) y = ch - bo - k.h - k.mar[B];
  else y = b.ay + k.sy - sy + scrollY - c.ay - c.bor[T] + k.mar[T];
  settle(k, c.ax + c.bor[L] + x - scrollX, c.ay + c.bor[T] + y - scrollY, cb, root);
  k.low = c === b || c.kids.length ? y + k.h : -Infinity;
  (c.held ??= new Set()).add(k);
  c.contentH = Math.max(c.contentH, k.low);
}
