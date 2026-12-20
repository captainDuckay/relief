import { wordCount, wordCountLabel } from './functions';

describe('note pad', () => {
  it('counts words across lines and spaces', () => {
    expect(wordCount('  one two\nthree ')).toBe(3);
    expect(wordCount('   ')).toBe(0);
  });

  it('says word or words', () => {
    expect(wordCountLabel(1)).toBe('1 word');
    expect(wordCountLabel(0)).toBe('0 words');
  });
});
