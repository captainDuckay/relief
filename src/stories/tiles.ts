const FRAMES_AT_REST = 10;

export async function framesRequestedAtRest(): Promise<number> {
  const requestFrame = window.requestAnimationFrame;
  let requested = 0;
  window.requestAnimationFrame = (callback) => {
    requested++;
    return requestFrame.call(window, callback);
  };
  try {
    for (let frame = 0; frame < FRAMES_AT_REST; frame++) {
      await new Promise((resolve) => requestFrame.call(window, resolve));
    }
  } finally {
    window.requestAnimationFrame = requestFrame;
  }
  return requested;
}

export function inkOf(tiles: Element): string {
  return tiles.querySelector<HTMLCanvasElement>('canvas.ink')!.toDataURL();
}

export function isPainted(tiles: Element): boolean {
  const ink = tiles.querySelector<HTMLCanvasElement>('canvas.ink')!;
  if (!tiles.getBoundingClientRect().height || !ink.width || !ink.height) return false;
  const { data } = ink.getContext('2d')!.getImageData(0, 0, ink.width, ink.height);
  return data.some((channel, i) => i % 4 === 3 && channel > 0);
}
