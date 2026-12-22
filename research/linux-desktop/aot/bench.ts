/* oxlint-disable */
/** Relief's drawing core with nothing of Angular or the DOM: the same work, whatever compiled it. */
import { drawButton } from '../../../src/lib/relief/button/functions';
import { drawSwitch } from '../../../src/lib/relief/switch/functions';
import { drawTextBlock } from '../../../src/lib/relief/text/functions';
import { drawWindowChrome } from '../../../src/lib/relief/window/functions';
import type { Bitmap } from '../../../src/lib/relief/core/raster';

let hash = 2166136261;
function add(b: Bitmap): void {
  hash = Math.imul(hash ^ b.width, 16777619);
  hash = Math.imul(hash ^ b.height, 16777619);
  for (let i = 0; i < b.data.length; i++) hash = Math.imul(hash ^ b.data[i], 16777619);
}
function round(n: number): void {
  for (let i = 0; i < n; i++) {
    add(
      drawWindowChrome({
        width: 236,
        height: 140,
        title: 'Relief HD',
        active: i % 2 === 0,
        collapsed: false,
        closable: true,
        zoomable: true,
        minimizable: true,
        resizable: true,
      })!,
    );
    add(
      drawButton({
        label: 'Empty Trash',
        variant: 'filled',
        size: 'md',
        icon: 'trash',
        pressed: i % 3 === 0,
        hovered: false,
        focusVisible: true,
        disabled: false,
      }),
    );
    add(
      drawButton({
        label: 'Cancel',
        variant: 'outlined',
        size: 'sm',
        icon: null,
        pressed: false,
        hovered: true,
        focusVisible: false,
        disabled: i % 2 === 1,
      }),
    );
    add(
      drawSwitch({
        label: 'Do not disturb',
        travel: (i % 10) / 10,
        pressed: false,
        focusVisible: false,
        disabled: false,
      }),
    );
    add(
      drawTextBlock({
        text: 'Every pixel is a place. Relief is a design language of one bit.',
        wrapWidth: 150,
        align: 'start',
        inverse: false,
        underline: true,
        secondary: false,
        magnify: 1,
        visibleChars: -1,
        caret: false,
        padding: 0,
      }),
    );
  }
}
const a = Date.now();
round(1);
const b = Date.now();
round(300);
const c = Date.now();
console.log('hash ' + (hash >>> 0) + ' first ' + (b - a) + ' ms, each ' + (c - b) / 300 + ' ms');
