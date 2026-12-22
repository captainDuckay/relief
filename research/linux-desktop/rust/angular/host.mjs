// Runs beside Angular in V8. It turns each frame into a list for `scene.rs`, and input into events for the page.
// `native` and the calls on `host` are the whole border between the two languages.
import { Stage, applications, boot, server } from 'desk';
import { NOW, scenes } from '../../score/scenes.mjs';
import { CURSOR_HOTSPOTS } from '../../../../src/lib/relief/core/constants';
import { tileFillFraction, tileGeometry } from '../../../../src/lib/relief/core/functions';
import { cursor } from '../../../../src/lib/relief/core/icons';

const { native } = globalThis;
const LEFT = 0x110,
  RIGHT = 0x111;

// ------------------------------------------------------------ frames

const FILL = 1,
  TILES = 2,
  SURFACE = 3,
  VEIL = 4;
/** Numbers per step. `scene.rs` reads the same places. */
const STEP = 32;
const LABEL = /[\d.]+/g;

const stage = new Stage({ now: native.now });
let list = new Float64Array(STEP * 256);
let count = 0;
const names = new WeakMap();
let lastName = 0;
const nameOf = (el) => {
  if (!el) return 0;
  let n = names.get(el);
  if (!n) names.set(el, (n = ++lastName));
  return n;
};
function put(kind, el, values) {
  if ((count + 1) * STEP > list.length) {
    const more = new Float64Array(list.length * 2);
    more.set(list);
    list = more;
  }
  const at = count++ * STEP;
  list.fill(0, at, at + STEP);
  list[at] = kind;
  list[at + 1] = nameOf(el);
  for (let i = 0; i < values.length; i++) list[at + 2 + i] = values[i];
}

/** Bitmaps the other side has: those of the frame before this one. */
let held = new Set();
let holding = new Set();
const bitmaps = new WeakMap();
let lastBitmap = 0;
function bitmapOf(data, width, height) {
  let id = bitmaps.get(data);
  if (!id) bitmaps.set(data, (id = ++lastBitmap));
  if (!held.has(id) && !holding.has(id)) native.bitmap(id, width, height, data);
  holding.add(id);
  return id;
}
const parsed = new Map();
const channels = (spec) => {
  let c = parsed.get(spec);
  if (!c) {
    const hex = /^#(..)(..)(..)$/.exec(spec);
    c = hex ? hex.slice(1).map((h) => parseInt(h, 16)) : spec.match(LABEL).map(Number);
    parsed.set(spec, c);
  }
  return c;
};

stage.compositor.sink = {
  begin() {
    count = 0;
    holding = new Set();
  },
  fill(el, rect, top, span, from, to) {
    const lab = from !== to && from.lab && to.lab;
    const [a, b] = lab ? [from.lab, to.lab] : [from.rgba, to.rgba];
    put(FILL, el, [...rect, top, span, lab ? 1 : 0, a[0], a[1], a[2], b[0], b[1], b[2]]);
  },
  tiles(el, { tiles, lit, clip, x, y, lift, sink, strength, screen }) {
    const { bitmap, geo, colors, settled } = tiles;
    const [r, g, b, a = 1] = channels(colors.shadow);
    // The shadow is thrown from the middle of a tile, which is not quite the middle of its cell.
    const centre = Math.floor(geo.gap / 2) - geo.gap / 2;
    const tone = (spec) => channels(spec)[0] / 255;
    put(TILES, el, [
      ...clip,
      bitmapOf(lit, bitmap.width, bitmap.height),
      x,
      y,
      geo.device,
      geo.gap,
      geo.radius,
      geo.shadowBlur / 2,
      geo.shadowX + centre,
      geo.shadowY + centre,
      r / 255,
      g / 255,
      b / 255,
      settled ? a * strength * tileFillFraction(geo) : 0,
      lift[0],
      lift[1],
      sink,
      screen ? 1 : 0,
      tone(colors.ink),
      tone(colors.quiet),
      tone(colors.highlight),
      tone(colors.lowlight),
      tone(colors.quietHighlight),
      tone(colors.quietLowlight),
      geo.tier === 'monument' ? 1 : 0,
    ]);
  },
  veil(unit) {
    put(VEIL, null, [0, 0, stage.compositor.width, stage.compositor.height, unit]);
  },
  end() {
    held = holding;
    native.scene(list, count * STEP);
  },
};
stage.compositor.foreign = (el, x, y, w, h) => {
  const id = Number(el.getAttribute('data-surface') ?? 0);
  if (!id) return false;
  const s = stage.devicePixelRatio;
  put(SURFACE, el, [
    Math.round(x * s),
    Math.round(y * s),
    Math.round(w * s),
    Math.round(h * s),
    id,
  ]);
  return true;
};

// ------------------------------------------------------------ the mouse pointer, when nobody else draws it

const CURSORS = { pointer: 'pointer', text: 'text' };
let shape = '';
/** The library's own pointer. It lies on paper of its own, so its tiles keep their gaps over dark windows and text. */
function point(wanted) {
  const name = CURSORS[wanted] ?? 'arrow';
  if (!native.pointed || name === shape) return;
  shape = name;
  const { width, height, data } = cursor(name);
  const geo = tileGeometry(3, native.scale);
  const [w, h] = [width + 2, height + 2];
  const ink = new Uint8Array(w * h);
  const edge = new Uint8Array(w * h);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[y * width + x]) {
        ink[(y + 1) * w + x + 1] = 1;
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) edge[(y + j) * w + x + i] = 1;
      }
  const [hx, hy] = CURSOR_HOTSPOTS[name];
  const layer = (bits, tone, lights, gap = geo.gap) => {
    const step = new Array(STEP).fill(0);
    step[0] = TILES;
    step[6] = ++lastBitmap;
    native.bitmap(step[6], w, h, bits);
    step[7] = -(hx + 1) * geo.device;
    step[8] = -(hy + 1) * geo.device;
    step[9] = geo.device;
    step[10] = gap;
    step[11] = gap && geo.radius;
    step[12] = 1;
    step[22] = lights;
    step[23] = step[24] = tone;
    return step;
  };
  const layers = [layer(ink, 0.13, 0), layer(edge, 1, 1), layer(edge, 0.8, 1, 0)];
  native.pointer(Float64Array.from(layers.flat()));
}

// ------------------------------------------------------------ applications

const change = (id, to) =>
  applications.update((all) => all.map((a) => (a.id === id ? { ...a, ...to } : a)));
server.spawn = (command) => native.spawn(command);
server.close = (id) => native.close(id);
server.focus = (id) => native.focus(id);
server.resize = (id, w, h) => native.resize(id, w, h);

// ------------------------------------------------------------ input

const NAMED = {
  0xff0d: 'Enter',
  0xff1b: 'Escape',
  0xff09: 'Tab',
  0xfe20: 'Tab',
  0xff08: 'Backspace',
  0xffff: 'Delete',
  0xff51: 'ArrowLeft',
  0xff52: 'ArrowUp',
  0xff53: 'ArrowRight',
  0xff54: 'ArrowDown',
  0xff50: 'Home',
  0xff57: 'End',
  0xffe1: 'Shift',
  0xffe3: 'Control',
  0xffe9: 'Alt',
  0xffeb: 'Meta',
};
const surfaceOf = (el) => el?.closest('[data-surface]') ?? null;
const idOf = (el) => Number(el?.getAttribute('data-surface') ?? 0);
const mouse = { x: 0, y: 0 };
let grabbed = null;

globalThis.host = {
  /** One turn of the page. Says how many milliseconds there is nothing to do. */
  step: () => Math.min(1000, stage.step()),
  resize: (w, h, scale) => stage.resize(w, h, scale),
  opened: (id, title, width, height) =>
    applications.update((all) => [...all, { id, title, width, height }]),
  titled: (id, title) => change(id, { title }),
  closed: (id) => applications.update((all) => all.filter((a) => a.id !== id)),
  /** The three below say which application the event is for, or 0 when the page has taken it. */
  motion(x, y) {
    Object.assign(mouse, { x, y });
    const el = stage.pointerMove(x, y);
    const over = surfaceOf(el);
    if (native.pointed) point(over || !el ? '' : stage.computed(el).p['cursor']);
    return idOf(grabbed ?? over);
  },
  button(code, down) {
    const which = code === RIGHT ? 2 : 0;
    if (down) {
      const el = surfaceOf(stage.hitTest(mouse.x, mouse.y));
      stage.pointerDown(mouse.x, mouse.y, which);
      grabbed = el;
      return idOf(el);
    }
    stage.pointerUp(mouse.x, mouse.y, which);
    const id = idOf(grabbed);
    grabbed = null;
    return id;
  },
  key(sym, down, shiftKey, ctrlKey, altKey, metaKey) {
    const id = idOf(surfaceOf(stage.document.activeElement));
    if (id) return id;
    const key = NAMED[sym] ?? (sym >= 32 && sym < 256 ? String.fromCharCode(sym) : '');
    const mods = { shiftKey: !!shiftKey, ctrlKey: !!ctrlKey, altKey: !!altKey, metaKey: !!metaKey };
    if (key) down ? stage.keyDown(key, mods) : stage.keyUp(key, mods);
    return 0;
  },
  wheel(dx, dy) {
    const id = idOf(surfaceOf(stage.hitTest(mouse.x, mouse.y)));
    if (!id) stage.wheel(mouse.x, mouse.y, dy, dx);
    return id;
  },
};

// ------------------------------------------------------------ the 13 scenes, to compare with Chromium

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function play() {
  const { host } = globalThis;
  const click = (x, y) => (host.motion(x, y), host.button(LEFT, true), host.button(LEFT, false));
  for (const { name, steps } of scenes(native.scale).SCENES) {
    for (const [op, a, b, c, d] of steps) {
      if (op === 'click') click(a, b);
      else if (op === 'move') host.motion(a, b);
      else if (op === 'key') stage.press(a);
      else if (op === 'on') {
        const box = stage.document.querySelector(a).getBoundingClientRect();
        click(box.x + box.width / 2, box.y + box.height / 2);
      } else if (op === 'type')
        for (const key of a) {
          stage.press(key);
          await wait(20);
        }
      else if (op === 'drag') {
        host.motion(a, b);
        host.button(LEFT, true);
        for (let i = 1; i <= 4; i++) {
          host.motion(a + ((c - a) * i) / 4, b + ((d - b) * i) / 4);
          await wait(40);
        }
        host.button(LEFT, false);
      }
      await wait(60);
    }
    await wait(2200);
    native.shot(name);
    await wait(900);
  }
  native.quit();
}

// ------------------------------------------------------------ start

if (native.fixed) {
  const Real = Date;
  const base = NOW - native.now();
  globalThis.Date = class extends Real {
    constructor(...a) {
      if (a.length) super(...a);
      else super(base + native.now());
    }
    static now() {
      return base + native.now();
    }
  };
}
stage.install(globalThis);
if (native.scenes) globalThis.navigator.platform = 'MacIntel';
stage.resize(native.width, native.height, native.scale);
point('');
boot(stage).then(
  () => native.scenes && wait(1500).then(play),
  (e) => console.log(`failed: ${e}\n${e?.stack}`),
);
