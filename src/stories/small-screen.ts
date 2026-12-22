import { expect, waitFor } from 'storybook/test';

/** A story in a 1100 x 640 window with large tiles. */
export const SMALL_SCREEN = {
  globals: { pitch: '4', viewport: { value: 'small' } },
  parameters: {
    viewport: {
      options: { small: { name: 'Small', styles: { width: '1100px', height: '640px' } } },
    },
  },
};

/** Resizes the frame the story is in, and says whether it could: a story on its own page has none. */
export function resizeScreen(width: number, height: number): boolean {
  const frame = window.frameElement as HTMLElement | null;
  if (!frame) return false;
  frame.style.width = `${width}px`;
  frame.style.height = `${height}px`;
  return true;
}

function whyNotOnScreen(element: Element): string {
  const box = element.getBoundingClientRect();
  if (box.left < -1 || box.top < -1) return 'cut off at the top or left';
  if (box.right > innerWidth + 1 || box.bottom > innerHeight + 1) {
    return 'cut off at the bottom or right';
  }
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return element.contains(hit) ? '' : 'covered or scrolled away';
}

/** Every element is whole on the screen, with nothing over it. */
export const expectOnScreen = (...elements: readonly Element[]): Promise<void> =>
  waitFor(async () => {
    for (const element of elements) await expect(whyNotOnScreen(element)).toBe('');
  });

/** `element` is on the screen once what it is in has scrolled to it. */
export const expectReachable = (element: Element): Promise<void> =>
  waitFor(async () => {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    await expect(whyNotOnScreen(element)).toBe('');
  });
