import { spacedCode } from './functions';

describe('spacedCode', () => {
  it('breaks a long code in two halves, the first the longer', () => {
    expect(spacedCode('482913')).toBe('482 913');
    expect(spacedCode('48291')).toBe('482 91');
  });

  it('leaves a short one whole', () => {
    expect(spacedCode('0000')).toBe('0000');
  });
});
