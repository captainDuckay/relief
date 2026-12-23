import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { CONTRAST_ATTRIBUTE } from './contrast';

const DEVICE_PIXEL_RATIO_PROPERTY = '--rl-dpr';
const THEME_ATTRIBUTES = ['data-rl-tone', CONTRAST_ATTRIBUTE, 'class'];

function currentDevicePixelRatio(): number {
  return window.devicePixelRatio || 1;
}

/**
 * Tells every tile canvas when it must repaint for reasons outside its own
 * inputs: the device pixel ratio changed (window moved to another display,
 * browser zoom), the window was resized (pitch may come from a media query),
 * or a plane changed its pitch or tone.
 *
 * Hue changes never need a repaint: tiles are blended into their plane, so a
 * plane can animate its hue on the GPU for free.
 *
 * It also publishes the device pixel ratio as `--rl-dpr` on the root element,
 * so `--rl-u` snaps to whole device pixels the way the tiles do.
 */
@Injectable({ providedIn: 'root' })
export class ReliefEnvironment {
  readonly #version = signal(0);
  readonly #devicePixelRatio = signal(
    typeof window === 'undefined' ? 1 : currentDevicePixelRatio(),
  );

  /** Bumps whenever every canvas should repaint. */
  readonly version = this.#version.asReadonly();
  readonly devicePixelRatio = this.#devicePixelRatio.asReadonly();

  constructor() {
    if (typeof window === 'undefined') return;
    const destroyRef = inject(DestroyRef);

    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.invalidate());
    };
    window.addEventListener('resize', onResize);

    let resolutionQuery: MediaQueryList | undefined;
    const watchDevicePixelRatio = () => {
      resolutionQuery?.removeEventListener('change', onDevicePixelRatioChange);
      resolutionQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      resolutionQuery.addEventListener('change', onDevicePixelRatioChange);
    };
    const onDevicePixelRatioChange = () => {
      this.#devicePixelRatio.set(currentDevicePixelRatio());
      this.#publishDevicePixelRatio();
      watchDevicePixelRatio();
    };
    watchDevicePixelRatio();
    this.#publishDevicePixelRatio();

    const themeObserver = new MutationObserver(() => this.invalidate());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: THEME_ATTRIBUTES,
    });

    destroyRef.onDestroy(() => {
      window.removeEventListener('resize', onResize);
      resolutionQuery?.removeEventListener('change', onDevicePixelRatioChange);
      themeObserver.disconnect();
    });
  }

  /** Asks every canvas to repaint on the next frame. */
  invalidate(): void {
    this.#version.update((v) => v + 1);
  }

  #publishDevicePixelRatio(): void {
    document.documentElement.style.setProperty(
      DEVICE_PIXEL_RATIO_PROPERTY,
      `${this.#devicePixelRatio()}`,
    );
  }
}
