import type { StoryMetrics } from './models';

export type MetricName = {
  [K in keyof StoryMetrics]: StoryMetrics[K] extends number ? K : never;
}[keyof StoryMetrics];

/** `timeout` means the story or its play function never finished; its numbers are partial. */
export type StoryStatus = 'ok' | 'timeout' | 'error';
