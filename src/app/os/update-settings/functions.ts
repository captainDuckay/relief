import { UpdateState } from '../machine/types';

export function updateLine(state: UpdateState, waiting: number): string {
  if (state === 'checking') return 'Looking for updates…';
  if (state === 'installing') return 'Installing…';
  if (!waiting) return 'Everything is up to date.';
  return waiting === 1 ? '1 update is waiting.' : `${waiting} updates are waiting.`;
}
