import { DRAFT, LETTERS } from './constants';
import { lettersIn } from './functions';

describe('lettersIn', () => {
  it('lists a mailbox, with the draft on top once there is one', () => {
    expect(lettersIn('starred', false)).toEqual(LETTERS['starred']);
    expect(lettersIn('starred', true)).toEqual([DRAFT, ...LETTERS['starred']]);
  });

  it('is empty for an unknown mailbox', () => {
    expect(lettersIn('spam', false)).toEqual([]);
  });
});
