import { repeatProblem } from './functions';

describe('a password typed twice', () => {
  it('says nothing while the second is still being typed', () => {
    expect(repeatProblem('tiles', 'til')).toBe('');
    expect(repeatProblem('', '')).toBe('');
  });

  it('says when they differ', () => {
    expect(repeatProblem('tiles', 'tilos')).toBe('These are different.');
    expect(repeatProblem('tiles', 'tiles')).toBe('');
  });
});
