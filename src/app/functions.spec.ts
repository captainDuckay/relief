import { pageFromQuery } from './functions';

describe('pageFromQuery', () => {
  it('picks the page named in the query', () => {
    expect(pageFromQuery('?page=settings')).toBe('settings');
    expect(pageFromQuery('?scene=mail&page=os')).toBe('os');
    expect(pageFromQuery('?page=play')).toBe('play');
  });

  it('falls back to the showcase', () => {
    expect(pageFromQuery('')).toBe('showcase');
    expect(pageFromQuery('?page=nowhere')).toBe('showcase');
  });
});
