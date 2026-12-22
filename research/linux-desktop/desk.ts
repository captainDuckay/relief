/* oxlint-disable */
/** The entry point: a stage first, then the unmodified Angular desktop on it. */
import { ApplicationRef, Type, provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import type { Stage } from './stage/stage.ts';
import { Os } from '../../src/app/os/os';

declare const RELIEF_CSS: string;

export async function boot(
  stage: Stage,
  root: Type<unknown> = Os,
  tag = 'app-os',
): Promise<ApplicationRef> {
  const doc = stage.document;
  const css = doc.createElement('style');
  css.textContent = RELIEF_CSS;
  doc.head.appendChild(css);
  doc.body.appendChild(doc.createElement(tag));
  return bootstrapApplication(root, { providers: [provideBrowserGlobalErrorListeners()] });
}
