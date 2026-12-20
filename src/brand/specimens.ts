import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  CHARACTER_SET,
  ICON_NAMES,
  RELIEF_HUES,
  ReliefButton,
  ReliefEnvironment,
  ReliefHueName,
  ReliefIcon,
  ReliefSurface,
  ReliefText,
  RevealDirection,
  Bitmap,
  ReliefTiles,
  drawText,
  measureText,
  tierFor,
  tileGeometry,
} from '../lib/relief';

/** The same glyphs at growing pitch: each resolution tier in turn. */
@Component({
  selector: 'brand-tier-ladder',
  imports: [ReliefSurface, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ladder">
      @for (step of steps(); track step.pitch) {
        <figure>
          <rl-surface class="cell" [pitch]="step.pitch">
            <rl-text text="Rg" />
          </rl-surface>
          <figcaption>
            <rl-text [text]="step.tier" />
            <rl-text [text]="step.detail" />
          </figcaption>
        </figure>
      }
    </div>
  `,
  styles: `
    .ladder {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: calc(var(--rl-u) * 10);
    }
    figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 4);
    }
    .cell {
      background: transparent;
    }
    figcaption {
      display: flex;
      flex-direction: column;
      gap: var(--rl-u);
    }
  `,
})
export class TierLadder {
  private readonly env = inject(ReliefEnvironment);
  protected readonly steps = computed(() => {
    const dpr = this.env.devicePixelRatio();
    // Pick CSS pitches that land on each tier for this screen.
    const targets = [2, 6, 12, 22];
    return targets.map((device) => {
      const pitch = Math.max(1, Math.round(device / dpr));
      const geo = tileGeometry(pitch, dpr);
      return {
        pitch,
        tier: tierFor(geo.device),
        detail: `${pitch} css px · ${geo.device} dev px · gap ${geo.gap}`,
      };
    });
  });
}

/** Every named hue as its own plane. */
@Component({
  selector: 'brand-palette',
  imports: [ReliefSurface, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid">
      @for (hue of hues; track hue.name) {
        <rl-surface class="swatch" [hue]="hue.name">
          <rl-text [text]="hue.label" />
          <rl-text [text]="hue.angle" />
        </rl-surface>
      }
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(calc(var(--rl-u) * 64), 1fr));
      gap: calc(var(--rl-u) * 3);
    }
    .swatch {
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: var(--rl-u);
      min-height: calc(var(--rl-u) * 44);
      padding: calc(var(--rl-u) * 5);
      border-radius: calc(var(--rl-u) * 3);
    }
  `,
})
export class Palette {
  protected readonly hues = (Object.keys(RELIEF_HUES) as ReliefHueName[])
    .concat('graphite')
    .map((name) => ({
      name,
      label: name[0].toUpperCase() + name.slice(1),
      angle:
        name === 'graphite'
          ? 'chroma 0.012'
          : `hue ${RELIEF_HUES[name as keyof typeof RELIEF_HUES]}°`,
    }));
}

/** Tone × contrast: the nine ways a plane and its tiles can relate. */
@Component({
  selector: 'brand-tone-grid',
  imports: [ReliefSurface, ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid">
      @for (tone of tones; track tone) {
        @for (contrast of contrasts; track contrast) {
          <rl-surface class="cell" [tone]="tone" [contrast]="contrast">
            <rl-text [text]="tone + ' · ' + contrast" />
            <rl-text text="Every pixel is a place." />
            <button rl-button size="sm" variant="filled" label="Action"></button>
          </rl-surface>
        }
      }
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: calc(var(--rl-u) * 3);
    }
    .cell {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: calc(var(--rl-u) * 4);
      padding: calc(var(--rl-u) * 6);
      border-radius: calc(var(--rl-u) * 3);
    }
  `,
})
export class ToneGrid {
  protected readonly tones = ['deep', 'pale', 'night'] as const;
  protected readonly contrasts = ['ambient', 'standard', 'high'] as const;
}

/** Relief Sans: the character set and the pitch scale. */
@Component({
  selector: 'brand-type-specimen',
  imports: [ReliefSurface, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="specimen">
      <rl-text [text]="characters" [maxWidth]="300" />
      <div class="scale">
        @for (pitch of [2, 3, 4, 6]; track pitch) {
          <div class="row">
            <rl-text class="caption" [text]="'pitch ' + pitch" />
            <rl-surface class="sample" [pitch]="pitch"
              ><rl-text text="Size is distance"
            /></rl-surface>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .specimen {
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 12);
    }
    .scale {
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 6);
    }
    .row {
      display: flex;
      align-items: center;
      gap: calc(var(--rl-u) * 8);
    }
    .caption {
      width: calc(var(--rl-u) * 40);
    }
    .sample {
      background: transparent;
    }
  `,
})
export class TypeSpecimen {
  protected readonly characters = CHARACTER_SET;
}

/** The icon set, magnified so the 2-pixel stems are visible. */
@Component({
  selector: 'brand-icon-gallery',
  imports: [ReliefIcon, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid">
      @for (name of names; track name) {
        <figure>
          <rl-icon [name]="name" [magnify]="2" />
          <rl-text [text]="name" />
        </figure>
      }
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, calc(var(--rl-u) * 56));
      gap: calc(var(--rl-u) * 8);
    }
    figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: calc(var(--rl-u) * 3);
    }
  `,
})
export class IconGallery {
  protected readonly names = ICON_NAMES;
}

/** How tiles arrive, from each direction. Replays on demand. */
@Component({
  selector: 'brand-motion',
  imports: [ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      <button
        rl-button
        variant="tonal"
        icon="play"
        label="Play again"
        (click)="run.set(run() + 1)"
      ></button>
      @for (key of [run()]; track key) {
        <div class="grid">
          @for (direction of directions; track direction) {
            <div class="cell">
              <rl-text [text]="direction" />
              <rl-text
                text="Tiles arrive"
                [reveal]="direction"
                [revealDuration]="1100"
                [revealDelay]="200"
                [magnify]="2"
              />
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .stack {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: calc(var(--rl-u) * 10);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(calc(var(--rl-u) * 150), 1fr));
      gap: calc(var(--rl-u) * 10);
      width: 100%;
    }
    .cell {
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 4);
    }
  `,
})
export class MotionDemo {
  protected readonly run = signal(0);
  protected readonly directions: RevealDirection[] = [
    'right',
    'left',
    'down',
    'up',
    'diagonal',
    'scatter',
  ];
}

/** Elevation: the same shape at four heights above its plane. */
@Component({
  selector: 'brand-depth',
  imports: [ReliefIcon, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      @for (level of levels; track level.value) {
        <figure>
          <rl-icon name="star" [magnify]="4" [elevation]="level.value" />
          <rl-text [text]="level.label" />
        </figure>
      }
    </div>
  `,
  styles: `
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: calc(var(--rl-u) * 20);
    }
    figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: calc(var(--rl-u) * 6);
    }
  `,
})
export class DepthDemo {
  protected readonly levels = [
    { value: 0.5, label: 'Etched 0.5' },
    { value: 1, label: 'Resting 1' },
    { value: 1.9, label: 'Raised 1.9' },
    { value: 2.6, label: 'Floating 2.6' },
  ];
}

/** Right and wrong, side by side, rendered for real. */
@Component({
  selector: 'brand-do-dont',
  imports: [ReliefSurface, ReliefText, ReliefButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pairs">
      <figure class="dont">
        <rl-surface class="cell"
          ><div style="opacity: 0.5">
            <button rl-button variant="filled" label="Unavailable"></button></div
        ></rl-surface>
        <figcaption>
          <rl-text text="Don't fade with opacity" /><rl-text
            secondary
            text="It cuts tiles off from the plane: raw gray."
            fill
          />
        </figcaption>
      </figure>
      <figure class="do">
        <rl-surface class="cell"
          ><button rl-button variant="filled" label="Unavailable" disabled></button
        ></rl-surface>
        <figcaption>
          <rl-text text="Do dither" /><rl-text
            secondary
            text="Half the tiles go. The rest keep their hue."
            fill
          />
        </figcaption>
      </figure>

      <figure class="dont">
        <rl-surface class="cell"
          ><div style="transform: scale(2.4); transform-origin: 0 0; width: max-content">
            <rl-text text="Big" /></div
        ></rl-surface>
        <figcaption>
          <rl-text text="Don't scale with CSS" /><rl-text
            secondary
            text="Tiles blur between device pixels, and the transform cuts them off from the plane."
            fill
          />
        </figcaption>
      </figure>
      <figure class="do">
        <rl-surface class="cell"
          ><rl-surface class="closer" [pitch]="7"><rl-text text="Big" /></rl-surface
        ></rl-surface>
        <figcaption>
          <rl-text text="Do change the pitch" /><rl-text
            secondary
            text="Bigger tiles, still on the device grid."
            fill
          />
        </figcaption>
      </figure>

      <figure class="dont">
        <rl-surface class="cell"
          ><rl-text text="Title" [magnify]="3" /><rl-text text="Body text"
        /></rl-surface>
        <figcaption>
          <rl-text text="Don't mix pitches on a plane" /><rl-text
            secondary
            text="Fat bits beside fine ones read as two grids."
            fill
          />
        </figcaption>
      </figure>
      <figure class="do">
        <rl-surface class="cell">
          <rl-surface class="closer" [pitch]="7"><rl-text text="Title" /></rl-surface>
          <rl-text text="Body text" />
        </rl-surface>
        <figcaption>
          <rl-text text="Do start a closer plane" /><rl-text
            secondary
            text="A new pitch is a new depth."
            fill
          />
        </figcaption>
      </figure>
    </div>
  `,
  styles: `
    .pairs {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: calc(var(--rl-u) * 8);
    }
    figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 4);
    }
    .cell {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;
      gap: calc(var(--rl-u) * 3);
      min-height: calc(var(--rl-u) * 48);
      padding: calc(var(--rl-u) * 6);
      border-radius: calc(var(--rl-u) * 3);
      overflow: hidden;
    }
    .closer {
      background: transparent;
    }
    figcaption {
      display: flex;
      flex-direction: column;
      gap: var(--rl-u);
    }
  `,
})
export class DoDont {}

/**
 * The cast shadow, before and after: the same raised layer with only the
 * contact shadow under each tile, and with the broad shadow the whole layer
 * throws onto the plane, as in the wallpaper's menus.
 */
@Component({
  selector: 'brand-cast-shadow',
  imports: [ReliefSurface, ReliefTiles, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pair">
      @for (side of sides; track side.label) {
        <figure>
          <rl-surface class="panel" [pitch]="9" [style.--rl-cast-strength]="side.cast">
            <rl-tiles [bitmap]="scene" [elevation]="1.6" />
          </rl-surface>
          <figcaption><rl-text [text]="side.label" /></figcaption>
        </figure>
      }
    </div>
  `,
  styles: `
    .pair {
      display: flex;
      flex-wrap: wrap;
      gap: calc(var(--rl-u) * 8);
    }
    figure {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: calc(var(--rl-u) * 4);
    }
    .panel {
      display: block;
      padding: 36px 40px 60px;
    }
  `,
})
export class CastShadowDemo {
  protected readonly sides = [
    { label: 'Contact shadow only', cast: 0 },
    { label: 'With the cast shadow', cast: 0.5 },
  ];
  /** Outlined capitals over a solid bar with a word knocked out of it. */
  protected readonly scene = (() => {
    const word = 'Point';
    const w = 4 + measureText(word) * 2 + 4;
    const b = new Bitmap(w, 38);
    const big = new Bitmap(measureText(word), 8);
    drawText(big, word, 0, 0);
    // Outline the doubled word, the way the wallpaper draws its menu items.
    const solid = big.scale(2);
    const ring = solid.dilate(1);
    ring.blit(solid, 1, 1, 'clear');
    b.blit(ring, 2, 0);
    b.fillRect(0, 22, w, 16);
    drawText(b, '24 pt', 6, 26, { ink: 0 });
    return b;
  })();
}
