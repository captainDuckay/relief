import {
  ChangeDetectionStrategy,
  Component,
  Signal,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { ReliefEnvironment } from '../core/environment';
import { chromaFor, hueAngle, resolveContrast, resolveTone, spectrumDelay } from './functions';
import { ReliefCamera, ReliefContrast, ReliefHueName, ReliefTone } from './types';

/**
 * A plane: one hue, one pitch, one depth.
 *
 * Everything in Relief sits on a plane. The plane paints the gradient, and
 * every tile inside it is blended into that gradient. Nest a surface to start
 * a new plane, for example a snackbar in a warning hue.
 */
@Component({
  selector: 'rl-surface',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './surface.html',
  styleUrl: './surface.css',
  host: {
    '[attr.data-rl-tone]': 'resolvedTone()',
    '[attr.data-rl-contrast]': 'resolvedContrast()',
    '[attr.data-camera]': 'camera()',
    '[class.spectrum]': 'spectrum()',
    '[style.animation-delay]': 'spectrum() ? _spectrumDelay() : null',
    '[class.drift]': 'drift()',
    '[class.fixed]': 'fixed()',
    '[style.--rl-hue]': '_hueAngle()',
    '[style.--rl-chroma]': '_chroma()',
    '[style.--rl-pitch]': 'pitch()',
  },
})
export class ReliefSurface {
  /** A named hue or an OKLCH hue angle. Inherits from the parent plane when unset. */
  readonly hue = input<ReliefHueName | number | undefined>(undefined);
  readonly tone = input<ReliefTone | undefined>(undefined);
  readonly contrast = input<ReliefContrast | undefined>(undefined);
  /** CSS pixels per tile. Inherits when unset. */
  readonly pitch = input<number | undefined>(undefined);
  /** Walk slowly through every hue. */
  readonly spectrum = input(false, { transform: booleanAttribute });
  readonly camera = input<ReliefCamera>('flat');
  /** Pan slowly under the camera. Only applies when the camera is tilted. */
  readonly drift = input(false, { transform: booleanAttribute });
  /** Pin the gradient to the viewport, so floating planes can match it exactly. */
  readonly fixed = input(false, { transform: booleanAttribute });

  readonly #parent = inject(ReliefSurface, { optional: true, skipSelf: true });
  readonly #env = inject(ReliefEnvironment);
  readonly #moreContrast =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-contrast: more)').matches;

  readonly resolvedTone: Signal<ReliefTone> = computed(() =>
    resolveTone(this.tone(), this.#parent?.resolvedTone(), this.#moreContrast),
  );
  readonly resolvedContrast: Signal<ReliefContrast> = computed(() =>
    resolveContrast(this.contrast(), this.#parent?.resolvedContrast(), this.#moreContrast),
  );

  protected readonly _hueAngle = computed(() => hueAngle(this.hue()));
  protected readonly _spectrumDelay = computed(() => spectrumDelay(this._hueAngle()));
  protected readonly _chroma = computed(() => chromaFor(this.hue()));

  constructor() {
    // Tone, contrast and pitch change the tiles themselves: repaint. So does
    // tilting, which changes supersampling. Turning left or right does not.
    const tilted = computed(() => this.camera() !== 'flat');
    let mounted = false;
    effect(() => {
      this.resolvedTone();
      this.resolvedContrast();
      this.pitch();
      tilted();
      if (!mounted) {
        mounted = true;
        return;
      }
      this.#env.invalidate();
    });
  }
}
