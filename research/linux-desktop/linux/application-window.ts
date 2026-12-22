/* oxlint-disable */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { ReliefWindow } from '../../../src/lib/relief';
import { Application, server } from './applications';

/** An ordinary Relief window whose content is drawn by another program. */
@Component({
  selector: 'app-application-window',
  imports: [ReliefWindow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rl-window
      [title]="application().title"
      [x]="24 + 14 * (application().id - 1)"
      [y]="16 + 14 * (application().id - 1)"
      [width]="232"
      [height]="132"
      (closed)="_close()"
    >
      <div
        #client
        class="client"
        tabindex="0"
        [attr.data-surface]="application().id"
        [attr.aria-label]="application().title"
        (focus)="_focus(application().id)"
        (blur)="_focus(0)"
      ></div>
    </rl-window>
  `,
  styles: `
    :host {
      display: block;
    }
    .client {
      width: 100%;
      height: 100%;
      outline: none;
    }
  `,
})
export class ApplicationWindow {
  readonly application = input.required<Application>();
  private readonly client = viewChild.required<ElementRef<HTMLElement>>('client');

  constructor() {
    const gone = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.client().nativeElement;
      const sizes = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0)
          server.resize(this.application().id, Math.floor(width), Math.floor(height));
      });
      sizes.observe(el);
      gone.onDestroy(() => sizes.disconnect());
      el.focus();
    });
  }

  protected _close(): void {
    server.close(this.application().id);
  }
  protected _focus(id: number): void {
    server.focus(id);
  }
}
