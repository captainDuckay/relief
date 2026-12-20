import { ReliefNotification } from '../../../lib/relief';
import { withDismissed, withQueued } from './functions';

describe('notification queue', () => {
  const note = (id: string): ReliefNotification => ({ id, title: id });

  it('puts the newest first and drops the oldest past the limit', () => {
    const queue = [note('b'), note('a')];
    expect(withQueued(queue, note('c'), 2).map((n) => n.id)).toEqual([
      'c',
      'b',
    ]);
  });

  it('dismisses one by id', () => {
    expect(withDismissed([note('a'), note('b')], 'a').map((n) => n.id)).toEqual(
      ['b'],
    );
  });
});
