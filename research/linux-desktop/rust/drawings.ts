// The drawings that the library and its Rust port must make alike.
import { bigIcon } from '../../../src/lib/relief/core/big-icons';
import { textBitmap, truncateText } from '../../../src/lib/relief/core/font';
import { ICON_NAMES, icon } from '../../../src/lib/relief/core/icons';
import { CHARACTER_SET } from '../../../src/lib/relief/core/font';
import { Bitmap } from '../../../src/lib/relief/core/raster';
import { BigIconName } from '../../../src/lib/relief/core/types';
import { drawDesktopIcon } from '../../../src/lib/relief/desktop-icon/functions';
import { drawDockIcon } from '../../../src/lib/relief/dock/functions';
import { userTileBitmap } from '../../../src/lib/relief/lock-screen/functions';
import { drawMenuPanel, drawMenuTrigger, menuLayout } from '../../../src/lib/relief/menu/functions';
import { drawToolbar } from '../../../src/lib/relief/toolbar/functions';
import { drawWindowChrome } from '../../../src/lib/relief/window/functions';

export function hash(b: Bitmap): number {
  let h = 2166136261;
  for (const v of b.data) h = Math.imul(h ^ v, 16777619);
  return h >>> 0;
}
const BIG: BigIconName[] = [
  'folder',
  'document',
  'text',
  'disk',
  'trash',
  'trash-full',
  'mail',
  'clock',
  'paint',
  'calculator',
  'settings',
  'terminal',
  'note',
  'music',
];
/** Makes each drawing and hands it to `show` with its name. */
export function drawings(show: (name: string, b: Bitmap) => void): void {
  for (const c of CHARACTER_SET) show(`glyph ${c}`, textBitmap(c));
  for (const t of ['Relief HD', 'Every pixel is a place.', 'åæø ☃ “quoted”'])
    show(`text ${t}`, textBitmap(t));
  for (const w of [0, 5, 20, 41, 70, 200])
    show(`cut ${w}`, textBitmap(truncateText('Holiday budget 2026', w)));
  for (const name of ICON_NAMES) show(`icon ${name}`, icon(name));
  for (const name of BIG)
    for (const selected of [false, true]) {
      show(`big ${name} ${selected}`, bigIcon(name, selected));
      show(
        `dock ${name} ${selected}`,
        drawDockIcon({ id: '', label: '', icon: name, running: selected }),
      );
      show(
        `desktop ${name} ${selected}`,
        drawDesktopIcon({
          icon: name,
          label: 'Holiday budget 2026',
          selected,
          focusVisible: false,
        }),
      );
    }
  for (const width of [60, 101, 160, 236, 419])
    for (const height of [18, 42, 127])
      for (const flags of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const [active, minimizable, collapsed] = [flags & 1, flags & 2, flags & 4].map(Boolean);
        const b = drawWindowChrome({
          width,
          height,
          title: 'ada@relief: ~',
          active,
          minimizable,
          collapsed,
          closable: true,
          zoomable: true,
          resizable: true,
        });
        show(`window ${width} ${height} ${flags}`, b!);
      }
  for (const [w, h] of [
    [362, 54],
    [40, 40],
    [41, 90],
    [12, 7],
  ])
    show(`pill ${w} ${h}`, drawToolbar('floating', w, h));
  for (const label of ['File', 'Edit', 'Special'])
    for (const open of [false, true])
      show(
        `trigger ${label} ${open}`,
        drawMenuTrigger({
          variant: 'bar',
          label,
          icon: null,
          open,
          pressed: false,
          focusVisible: false,
          disabled: false,
        }),
      );
  const items = [
    { label: 'New Terminal', shortcut: '⌘N' },
    { divider: true },
    { label: 'Close Window', shortcut: '⌘W', disabled: true },
    { label: 'Log Out' },
  ];
  for (const active of [-1, 0, 2, 3])
    show(`menu ${active}`, drawMenuPanel(items, active, menuLayout(items)));
  for (const [name, avatar] of [
    ['Ada Lovelace', 'star'],
    ['Charles Babbage', 'star'],
    ['Guest', 'sparkle'],
  ] as const)
    for (const focused of [false, true])
      show(`user ${name} ${focused}`, userTileBitmap(name, avatar, { pressed: false, focused }));
}
