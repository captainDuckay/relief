import { readFile } from 'node:fs/promises';
import type { PerfReport } from './models';

export async function readReport(path: string): Promise<PerfReport | undefined> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as PerfReport;
  } catch {
    return undefined;
  }
}
