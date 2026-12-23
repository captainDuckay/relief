import { blockerReasons, blockersText, countdownText } from './functions';

describe('power dialog', () => {
  const shutDown = { id: 'off', label: 'Shut down' };

  it('counts down to the default choice, unless a program needs time', () => {
    expect(countdownText(shutDown, 60, false)).toBe('Nothing chosen? Shut down in 60 seconds.');
    expect(countdownText(shutDown, 1, false)).toBe('Nothing chosen? Shut down in 1 second.');
    expect(countdownText(shutDown, 60, true)).toBe('');
    expect(countdownText(undefined, 60, false)).toBe('');
  });

  it('names the programs that are not finished', () => {
    expect(blockersText([])).toBe('');
    expect(blockersText([{ name: 'Writer' }])).toMatch(/^Writer is not finished/);
    expect(blockersText([{ name: 'Files' }, { name: 'Music' }, { name: 'Writer' }])).toMatch(
      /^Files, Music and Writer are/,
    );
  });

  it('names a program once, and says all it has to say', () => {
    const writer = [
      { name: 'Writer', reason: 'Minutes is not saved.' },
      { name: 'Writer', reason: 'Budget is not saved.' },
    ];
    expect(blockersText(writer)).toMatch(/^Writer is not finished/);
    expect(blockerReasons([...writer, { name: 'Files' }])).toEqual([
      'Writer: Minutes is not saved.',
      'Writer: Budget is not saved.',
    ]);
  });
});
