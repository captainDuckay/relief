// Uses the desktop at random, and demands after every step that the styles and boxes
// are the ones worked out from nothing. usage: monkey.mjs <desk.js> [steps] [seed]
// LOCKED=1 signs in first. EDIT=1 changes the page itself instead, with selectors that Relief has none of.
import { resolve } from 'node:path';

const [desk, steps = '2000', seed = '1'] = process.argv.slice(2);
const { Stage, boot } = await import(resolve(desk));
const nextTurn = setImmediate;
const wait = () => new Promise((r) => nextTurn(r));
let now = 0;
const stage = new Stage({ now: () => now });
stage.install(globalThis);
stage.resize(1280, 800, 2);
const drop = () => {};
stage.compositor.sink = { begin: drop, fill: drop, tiles: drop, veil: drop, end: drop };
stage.compositor.foreign = () => false;

let state = Number(seed);
const random = (n) => {
  state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
  return ((state >> 8) / 0x7fffff) * n;
};
const pick = (list) => list[Math.floor(random(list.length * 0.9999))];

let checks = 0;
let did = 'boot';
const wrong = new Map();
function check() {
  checks++;
  for (const d of stage.differences()) if (!wrong.has(d)) wrong.set(d, did);
}
async function run(ms, checked = true) {
  const end = now + ms;
  for (let i = 0; i < 20000; i++) {
    await wait();
    const idle = stage.step();
    if (idle === 0) {
      if (checked) check();
      continue;
    }
    if (now + idle > end) break;
    now += Math.max(idle, 0.1);
  }
  now = end;
}
await boot(stage);
if (process.env.LOCKED) {
  await run(3200);
  stage.click(358, 486);
  await run(1600);
  for (const key of 'ada') (stage.press(key), await run(50));
  stage.press('Enter');
}
await run(2500);

const { document } = stage;
const USABLE = 'button, input, textarea, label, a, [tabindex]';
/** Somewhere in one of the elements that `selector` asks for, or just somewhere. */
function place(selector = pick([USABLE, USABLE, '*', ''])) {
  if (!selector) return [random(1280), random(800)];
  const all = document.querySelectorAll(selector).filter((e) => e.box && e.box.w > 0);
  if (!all.length) return [random(1280), random(800)];
  const r = pick(all).getBoundingClientRect();
  return [r.x + random(r.width), r.y + random(r.height)];
}
if (process.env.EDIT) {
  const css = `.k0 { color: red; padding: 3px } .k0 .k1 { width: 40px; color: inherit }
    .k1 > .k2 { position: absolute; left: 10px; top: 5px } .k2 + * { margin: 4px }
    .k2 ~ .k3 { --a: 7px } .k3 * { height: var(--a, 11px) } .k4:not(.k0) { display: flex; gap: 5px }
    .k4 > :first-child { border: 2px solid black } .k4 > :last-child { opacity: 0.5 }
    :is(.k5 > .k1, .k0 + .k1) .k3 { position: relative; top: 4px } .k5:empty { width: 20px; height: 9px }
    [data-a='1'] { display: none } [data-a='2'] [data-b] { translate: 3px 2px; overflow: auto }
    .k6 { display: contents } .k6::before { content: 'x'; padding: 2px; color: currentColor }
    .k5 .k6::before { width: 9px } .k7 { position: relative; padding: inherit; left: 2% }
    .k7:not(:first-child) .k2 { position: fixed; bottom: 3px } [class*='k3'] { min-width: 12px }
    .k3:last-of-type + .k5, .k3:disabled { overflow: hidden; height: 30px } #i1 .k1 { z-index: 2 }`;
  const sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.appendChild(sheet);
  const home = document.body.appendChild(document.createElement('div'));
  const made = [home];
  const depth = (e) => (e === home ? 0 : 1 + depth(e.parentElement));
  const here = (most = 99) => pick(made.filter((e) => e.isConnected && depth(e) <= most));
  const edits = {
    add() {
      const e = document.createElement(pick(['div', 'div', 'span', 'button']));
      e.className = `k${Math.floor(random(8))} k${Math.floor(random(8))}`;
      here(5).insertBefore(e, null);
      made.push(e);
    },
    class: () => here().classList.toggle(`k${Math.floor(random(8))}`),
    classes: () => (here().className = `k${Math.floor(random(8))} k${Math.floor(random(8))}`),
    attribute: () => here().setAttribute(pick(['data-a', 'data-b']), pick(['1', '2', '3'])),
    unset: () => here().removeAttribute(pick(['data-a', 'data-b', 'id', 'hidden', 'disabled'])),
    flag: () => here().setAttribute(pick(['hidden', 'disabled', 'id']), 'i1'),
    text: () => here().appendChild(document.createTextNode(pick(['a', 'some words', ' ']))),
    retext() {
      const text = here().childNodes.find((n) => n.nodeType === 3);
      if (text) text.data = pick(['', 'b', 'other words']);
    },
    style: () =>
      here().style.setProperty(
        pick(['left', 'top', 'width', 'position', 'opacity', '--a', 'translate', 'display']),
        pick(['', '', '5px', '12px', '30%', 'absolute', 'relative', 'block', '0.3']),
      ),
    move() {
      const [a, b] = [here(), here(3)];
      if (a !== home && !a.contains(b)) b.insertBefore(a, pick([null, ...b.children]));
    },
    remove() {
      const e = here();
      if (e !== home) e.remove();
    },
  };
  const more = [
    '.k1 { margin: 3px } .k2 .k3 { width: 33px }',
    '.k0 { color: blue } .k6::before { height: 4px } * + .k7 { gap: 1px }',
    '@media (hover: hover) { .k4 { position: absolute } } .k1:not(.k5) { left: 6px }',
  ].map((text) => {
    const e = document.createElement('style');
    e.textContent = text;
    return e;
  });
  edits.sheet = () => {
    const e = pick(more);
    if (e.isConnected) e.remove();
    else document.head.insertBefore(e, pick([null, sheet]));
    stage.sheetsChanged();
  };
  const names = Object.keys(edits);
  const inside = () => made.filter((e) => e.isConnected).length;
  for (let i = 0; i < Number(steps); i++) {
    const count = 1 + Math.floor(random(3));
    did = `${i}:`;
    for (let k = 0; k < count; k++) {
      const what = inside() < 12 ? 'add' : inside() > 60 ? 'remove' : pick(names);
      did += ` ${what}`;
      edits[what]();
      if (random(1) < 0.2) stage.computed(here());
    }
    check();
    if (wrong.size) break;
  }
  console.log(`${checks} checks, ${wrong.size} differences`);
  for (const [d, at] of [...wrong].slice(0, 12)) console.log(`${at}: ${d}`);
  process.exit(wrong.size ? 1 : 0);
}
const KEYS = [
  'Tab',
  'Enter',
  'Escape',
  ' ',
  'ArrowDown',
  'ArrowUp',
  'ArrowRight',
  'a',
  'Backspace',
];
const used = {};
for (let i = 0; i < Number(steps); i++) {
  // Out of a dialog or the lock screen, so as not to stay there for the rest of it.
  if (i % 12 === 11) stage.press('Escape');
  const lock = i % 40 === 39 && document.querySelector('rl-lock-screen');
  if (lock?.box) {
    stage.click(358, 486);
    await run(1600);
    for (const key of 'ada') stage.press(key);
    stage.press('Enter');
    await run(1600);
  }
  const drags = random(1) < 0.15;
  const [x, y] = place(drags ? 'rl-window header, rl-window .title, rl-window .grip' : undefined);
  const what = drags
    ? 'drag'
    : pick(['move', 'move', 'move', 'click', 'click', 'drag', 'key', 'wheel', 'right']);
  used[what] = (used[what] ?? 0) + 1;
  did = `${i}: ${what} ${Math.round(x)},${Math.round(y)}`;
  if (what === 'move') stage.pointerMove(x, y);
  else if (what === 'click') stage.click(x, y);
  else if (what === 'right') (stage.pointerDown(x, y, 2), stage.pointerUp(x, y, 2));
  else if (what === 'wheel') stage.wheel(x, y, random(300) - 150);
  else if (what === 'key') stage.press(pick(KEYS));
  else {
    const [x1, y1] = place();
    stage.pointerDown(x, y);
    for (let k = 1; k <= 4; k++) {
      stage.pointerMove(x + ((x1 - x) * k) / 4, y + ((y1 - y) * k) / 4);
      check();
      await run(16);
    }
    stage.pointerUp(x1, y1);
  }
  check();
  await run(random(1) < 0.2 ? 600 : 40);
}
console.log(`${checks} checks, ${wrong.size} differences`, JSON.stringify(used));
for (const [d, at] of [...wrong].slice(0, 25)) console.log(`${at}: ${d}`);
process.exit(wrong.size ? 1 : 0);
