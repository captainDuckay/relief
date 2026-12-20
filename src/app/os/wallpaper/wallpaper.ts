import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { ReliefTiles, ReliefWindowManager } from '../../../lib/relief';
import { wallpaperBitmap } from '../preferences/functions';
import { DesktopPreferences } from '../preferences/desktop-preferences';

@Component({
  selector: 'app-wallpaper',
  imports: [ReliefTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  templateUrl: './wallpaper.html',
  styleUrl: './wallpaper.css',
})
export class Wallpaper {
  readonly #manager = inject(ReliefWindowManager);
  readonly #preferences = inject(DesktopPreferences);

  protected readonly _bitmap = computed(() =>
    wallpaperBitmap(this.#manager.size(), this.#preferences.pattern()),
  );
}
