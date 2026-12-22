// What both engines are asked to do. Coordinates are CSS pixels in a 1280 by 800 window, with tiles of 3.
const on = (label) => ['on', `button[aria-label="${label}"]`];
const SCENES = [
  { name: 'lock', steps: [] },
  { name: 'sign-in', steps: [['click', 358, 486]] },
  {
    name: 'desktop',
    steps: [
      ['type', 'hello'],
      ['key', 'Enter'],
    ],
  },
  { name: 'menu', steps: [['click', 98, 40]] },
  { name: 'closed', steps: [['click', 900, 160]] },
  {
    name: 'calculator',
    steps: [
      ['click', 820, 412],
      ['click', 910, 475],
      ['click', 1096, 475],
      ['click', 820, 538],
    ],
  },
  { name: 'dragged', steps: [['drag', 880, 288, 700, 390]] },
  { name: 'dock-hover', steps: [['move', 972, 706]] },
  { name: 'settings', steps: [['click', 862, 706]] },
  { name: 'night', steps: [['on', 'label[rl-radio-option]:last-of-type']] },
  {
    name: 'alert',
    steps: [
      ['click', 364, 40],
      ['move', 400, 105],
      ['click', 420, 105],
    ],
  },
  { name: 'alert-closed', steps: [['key', 'Escape']] },
  {
    name: 'file-dialog',
    steps: [
      ['click', 98, 40],
      ['click', 160, 152],
    ],
  },
];
export const NOW = new Date('2026-12-22T10:00:00').getTime();

/** The scenes at a density. A tile has at least 4 device pixels, so at 1 the same desktop needs a larger window. */
export function scenes(dpr) {
  const k = Math.max(3 * dpr, 4) / (3 * dpr);
  return {
    SIZE: { width: Math.round(1280 * k), height: Math.round(800 * k) },
    SCENES: SCENES.map(({ name, steps }) => ({
      name,
      steps: steps.map((step) => step.map((v) => (typeof v === 'number' ? v * k : v))),
    })),
  };
}
