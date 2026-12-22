// The desktop as a display server: pumps Wayland on one side and the stage on the other.
import { dlopen } from 'node:ffi';
import { readFileSync } from 'node:fs';
import { Stage, applications, boot, dirty, kernels, server } from 'desk';
import { useNative } from '../kernels/native.mjs';

const EVENT_INTS = 5;
const MAP = 1,
  UNMAP = 2,
  COMMIT = 3,
  TITLE = 4,
  MOTION = 5,
  BUTTON = 6,
  KEY = 7,
  AXIS = 8,
  OUTPUT = 9;
const LEFT = 0x110,
  RIGHT = 0x111;
const clock = performance;
const env = process.env;

const LIBRARY = env.DESK_LIBRARY ?? './libdesk.so';
if (env.DESK_KERNELS !== 'typescript') useNative(kernels, LIBRARY);
const { functions: desk } = dlopen(LIBRARY, {
  desk_begin: { arguments: ['i32', 'i32'], return: 'i32' },
  desk_poll: { arguments: ['i32', 'buffer', 'i32'], return: 'i32' },
  desk_present: { arguments: ['buffer', 'i32', 'i32', 'i32', 'i32', 'i32', 'i32'], return: 'void' },
  desk_surface: { arguments: ['i32', 'buffer', 'i32', 'i32'], return: 'i32' },
  desk_title: { arguments: ['i32', 'buffer', 'i32'], return: 'i32' },
  desk_resize: { arguments: ['i32', 'i32', 'i32'], return: 'void' },
  desk_focus: { arguments: ['i32'], return: 'void' },
  desk_close: { arguments: ['i32'], return: 'void' },
  desk_pointer: { arguments: ['i32', 'i32', 'i32', 'i32', 'i32'], return: 'void' },
  desk_key: { arguments: ['i32', 'i32', 'i32'], return: 'void' },
  desk_spawn: { arguments: ['string'], return: 'void' },
});

// ------------------------------------------------------------ applications

/** The last picture each application drew, as RGBA. */
const pictures = new Map();
const change = (id, to) =>
  applications.update((all) => all.map((a) => (a.id === id ? { ...a, ...to } : a)));
const text = new Uint8Array(256);
function titleOf(id) {
  const n = desk.desk_title(id, text, text.length);
  let s = '';
  for (let i = 0; i < n; i++) s += String.fromCharCode(text[i]);
  return s;
}
function read(id, w, h) {
  let p = pictures.get(id);
  if (!p || p.w !== w || p.h !== h) p = { w, h, pixels: new Uint8Array(w * h * 4) };
  if (!desk.desk_surface(id, p.pixels, w, h)) return;
  pictures.set(id, p);
  const el = stage.document.querySelector(`[data-surface="${id}"]`);
  if (el) stage.compositor.touch(el);
  dirty.paint = true;
}
server.spawn = (command) => desk.desk_spawn(command);
server.close = (id) => desk.desk_close(id);
server.focus = (id) => desk.desk_focus(id);
server.resize = (id, w, h) => desk.desk_resize(id, w, h);

const stage = new Stage({ now: () => clock.now() });
stage.compositor.foreign = (el, x, y, w, h, clip) => {
  const id = Number(el.getAttribute('data-surface') ?? 0);
  const picture = id ? pictures.get(id) : undefined;
  if (!picture) return false;
  const { pixels, width, height } = stage.compositor;
  const left = Math.round(x),
    top = Math.round(y);
  const x0 = Math.max(left, Math.ceil(clip[0]), 0);
  const x1 = Math.min(left + Math.min(picture.w, Math.round(w)), Math.floor(clip[2]), width);
  const y1 = Math.min(top + Math.min(picture.h, Math.round(h)), Math.floor(clip[3]), height);
  if (x1 <= x0) return true;
  for (let row = Math.max(top, Math.ceil(clip[1]), 0); row < y1; row++) {
    const from = ((row - top) * picture.w + x0 - left) * 4;
    pixels.set(picture.pixels.subarray(from, from + (x1 - x0) * 4), (row * width + x0) * 4);
  }
  return true;
};

/** What was painted since the screen was last given a frame. */
let fresh = [];
stage.painted = () => fresh.push(...stage.compositor.damage);

// ------------------------------------------------------------ input

const NAMED = {
  0xff0d: 'Enter',
  0xff1b: 'Escape',
  0xff09: 'Tab',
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
const mouse = { x: 0, y: 0 };
let grabbed = null;

function toApplication(el, button, pressed) {
  const at = el.getBoundingClientRect();
  desk.desk_pointer(
    Number(el.getAttribute('data-surface')),
    Math.round((mouse.x - at.x) * 256),
    Math.round((mouse.y - at.y) * 256),
    button,
    pressed,
  );
}
function moved(x, y) {
  mouse.x = x;
  mouse.y = y;
  const over = grabbed ?? surfaceOf(stage.pointerMove(x, y));
  if (over) toApplication(over, 0, 0);
  else desk.desk_pointer(0, 0, 0, 0, 0);
}
function pressed(button, down) {
  const which = button === RIGHT ? 2 : 0;
  if (down) {
    const el = surfaceOf(stage.hitTest(mouse.x, mouse.y));
    stage.pointerDown(mouse.x, mouse.y, which);
    grabbed = el;
  } else stage.pointerUp(mouse.x, mouse.y, which);
  if (grabbed) toApplication(grabbed, button, down ? 1 : 0);
  if (!down) grabbed = null;
}
function keyed(sym, code, down, mods) {
  if (surfaceOf(stage.document.activeElement)) return desk.desk_key(code, down, mods);
  const key = NAMED[sym] ?? (sym >= 32 && sym < 256 ? String.fromCharCode(sym) : '');
  const m = {
    shiftKey: !!(mods & 1),
    ctrlKey: !!(mods & 4),
    altKey: !!(mods & 8),
    metaKey: !!(mods & 64),
  };
  if (key) down ? stage.keyDown(key, m) : stage.keyUp(key, m);
}

const events = new Int32Array(EVENT_INTS * 128);
function handle(n) {
  for (let i = 0; i < n * EVENT_INTS; i += EVENT_INTS) {
    const type = events[i],
      a = events[i + 1],
      b = events[i + 2],
      c = events[i + 3],
      d = events[i + 4];
    if (type === MAP) {
      read(a, b, c);
      applications.update((all) => [...all, { id: a, title: titleOf(a), width: b, height: c }]);
    } else if (type === UNMAP) {
      pictures.delete(a);
      applications.update((all) => all.filter((x) => x.id !== a));
    } else if (type === COMMIT) read(a, b, c);
    else if (type === TITLE) change(a, { title: titleOf(a) });
    else if (type === MOTION) moved(a / 256, b / 256);
    else if (type === BUTTON) pressed(a, b === 1);
    else if (type === KEY) keyed(a, b, c, d);
    else if (type === AXIS)
      stage.wheel(mouse.x, mouse.y, a === 0 ? b / 256 : 0, a === 0 ? 0 : b / 256);
    else if (type === OUTPUT) stage.resize(a, b, 1);
  }
}

// ------------------------------------------------------------ a person at the machine, for the test

const KEYS = "\0\x1b1234567890-=\b\tqwertyuiop[]\n\0asdfghjkl;'`\0\\zxcvbnm,./";
const SHIFTED = { '|': '\\', _: '-', '"': "'", '>': '.', $: '4', '&': '7', '+': '=', ':': ';' };
const SYMS = { '\n': 0xff0d, '\b': 0xff08, '\t': 0xff09 };
const at = { x: 0, y: 0 };
const pace = { frames: 0, t: 0 };
const work = { style: 0, layout: 0, paint: 0, show: 0, poll: 0 };
function memory() {
  return /VmRSS:\s+(.*)/.exec(readFileSync('/proc/self/status', 'utf8'))?.[1];
}
const acts = {
  wait() {},
  move: (x, y) => (Object.assign(at, { x, y }), moved(x, y)),
  down: () => pressed(LEFT, true),
  up: () => pressed(LEFT, false),
  key(ch, down) {
    const shift = SHIFTED[ch] || (ch >= 'A' && ch <= 'Z');
    const code = ch === ' ' ? 57 : KEYS.indexOf(SHIFTED[ch] ?? ch.toLowerCase());
    keyed(SYMS[ch] ?? ch.charCodeAt(0), code, down ? 1 : 0, shift ? 1 : 0);
  },
  pace(label) {
    const { frames } = stage.spent;
    const t = clock.now();
    const share = Object.keys(work)
      .map((k) => `${k} ${(work[k] / Math.max(1, frames - pace.frames)).toFixed(1)}`)
      .join(', ');
    for (const k of Object.keys(work)) work[k] = 0;
    if (label !== 'start')
      console.log(
        `${label}: ${frames - pace.frames} frames, ${((t - pace.t) / Math.max(1, frames - pace.frames)).toFixed(1)} ms each (${share}); repainted ${JSON.stringify(stage.compositor.damage)}; resident ${memory()}`,
      );
    Object.assign(pace, { frames, t });
  },
  shot: (name) => desk.desk_spawn(`grim ${env.DESK_OUT ?? '.'}/${name}.png`),
  note(label) {
    const { style, layout, paint, frames } = stage.spent;
    console.log(
      `${label} t=${Math.round(clock.now() - born)}ms frames=${frames} style=${style.toFixed(1)} layout=${layout.toFixed(1)} paint=${paint.toFixed(1)}`,
    );
  },
  quit: () => process.exit(0),
};
const script = [];
const say = (wait, act, ...args) => script.push({ wait, act, args });
const click = (x, y) => (say(60, 'move', x, y), say(60, 'down'), say(60, 'up'));
const type = (s) => {
  for (const ch of s) (say(25, 'key', ch, true), say(10, 'key', ch, false));
};
if (env.DESK_SCRIPT) {
  say(1500, 'note', 'lock');
  click(358, 486);
  type('hey\n');
  say(1500, 'note', 'desktop');
  const [x, y] = (env.DESK_TERMINAL ?? '973,710').split(',').map(Number);
  click(x, y);
  say(2500, 'note', 'terminal');
  type(env.DESK_TYPE ?? 'uname -sr\n');
  say(1200, 'shot', 'terminal');
  say(1000, 'move', 300, 156);
  say(200, 'down');
  say(300, 'pace', 'start');
  for (let i = 1; i <= 60; i++) say(0, 'move', 300 + i * 6, 156 + i * 3);
  say(0, 'pace', 'drag');
  say(16, 'up');
  say(600, 'shot', 'dragged');
  say(1000, 'note', 'done');
  say(0, 'quit');
}

// ------------------------------------------------------------ the loop

const born = clock.now();
async function main() {
  if (!desk.desk_begin(Number(env.DESK_WIDTH ?? 1280), Number(env.DESK_HEIGHT ?? 800)))
    throw new Error('no display to serve');
  stage.install(globalThis);
  stage.resize(1280, 800, 1);
  handle(desk.desk_poll(0, events, 128));
  await boot(stage);
  let next = clock.now();
  let shown = false;
  let drawn = 0;
  for (;;) {
    const idle = stage.step();
    for (let i = 0; i < 12; i++) null;
    if (stage.presented) {
      stage.presented = false;
      const { pixels, width, height } = stage.compositor;
      const t = clock.now();
      let [x0, y0, x1, y1] = [width, height, 0, 0];
      for (const d of fresh)
        [x0, y0, x1, y1] = [
          Math.min(x0, d[0]),
          Math.min(y0, d[1]),
          Math.max(x1, d[2]),
          Math.max(y1, d[3]),
        ];
      fresh = [];
      if (x1 > x0) desk.desk_present(pixels, width, height, x0, y0, x1, y1);
      work.show += clock.now() - t;
      work.style += stage.spent.style;
      work.layout += stage.spent.layout;
      work.paint += stage.spent.paint;
      if (!shown) console.log(`first frame ${Math.round(clock.now() - born)}ms`);
      shown = true;
    }
    // A step without a wait comes once the one before it is on screen.
    const settled = script[0]?.wait > 0 || stage.spent.frames > drawn || clock.now() > next + 200;
    if (script.length && settled && clock.now() >= next + script[0].wait) {
      const { act, args } = script.shift();
      next = clock.now();
      drawn = stage.spent.frames;
      acts[act](...args);
    }
    const until = script.length ? next + (script[0].wait || 1000) - clock.now() : 1000;
    const t = clock.now();
    const n = desk.desk_poll(Math.max(0, Math.min(idle, until, 1000)) | 0, events, 128);
    work.poll += clock.now() - t;
    handle(n);
  }
}
main().catch((e) => {
  console.log(`failed: ${e}`);
  console.log(String(e?.stack));
  process.exit(1);
});
