import { firstName } from './functions';

describe('session', () => {
  it('calls people by their first name', () => {
    expect(firstName('Charles Babbage')).toBe('Charles');
    expect(firstName(' Guest ')).toBe('Guest');
  });
});
