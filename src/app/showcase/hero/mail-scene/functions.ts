import { DRAFT, LETTERS } from './constants';
import { Letter } from './models';

export function lettersIn(mailbox: string, drafted: boolean): readonly Letter[] {
  const letters = LETTERS[mailbox] ?? [];
  return drafted ? [DRAFT, ...letters] : letters;
}
