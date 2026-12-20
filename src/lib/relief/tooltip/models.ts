import { TooltipAlign } from './types';

export interface TooltipDrawing {
  readonly text: string;
  readonly align: TooltipAlign;
  /** Width of the content in pixels, so an edge-aligned point still lands on it. */
  readonly anchorWidth: number;
}
