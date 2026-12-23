import { ReliefNotification } from '../../../lib/relief';
import { withDismissed, withPosted, withQueued } from './functions';

describe('notification queue', () => {
  const note = (id: string): ReliefNotification => ({ id, title: id });

  it('puts the newest first and drops the oldest past the limit', () => {
    const queue = [note('b'), note('a')];
    expect(withQueued(queue, note('c'), 2).map((n) => n.id)).toEqual(['c', 'b']);
  });

  it('dismisses one by id', () => {
    expect(withDismissed([note('a'), note('b')], 'a').map((n) => n.id)).toEqual(['b']);
  });

  it('keeps what came in the history, newest first, with the time it came', () => {
    const seen = new Set(['a']);
    const history = [{ ...note('a'), time: '9:00' }];
    const posted = [note('b'), { ...note('a'), body: 'Changed' }];
    expect(withPosted(history, posted, (id) => !seen.has(id), '9:05', 20)).toEqual([
      { ...note('b'), time: '9:05' },
      { ...note('a'), body: 'Changed', time: '9:00' },
    ]);
  });

  it('forgets the oldest of a long history, and not what has left the screen', () => {
    const history = [note('b'), note('a')];
    expect(withPosted(history, [note('c')], () => true, '9:05', 2).map((n) => n.id)).toEqual([
      'c',
      'b',
    ]);
    expect(withPosted(history, [], () => true, '9:05', 20)).toEqual(history);
  });
});
