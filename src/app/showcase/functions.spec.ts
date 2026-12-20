import { heroPitchFor, startingPitch, windowToneFor } from './functions';

describe('showcase', () => {
  it('opens denser on a narrow screen', () => {
    expect(startingPitch(3, 1440)).toBe(3);
    expect(startingPitch(3, 390)).toBe(2);
    expect(startingPitch(1, 390)).toBe(1);
  });

  it('brings the hero closer than the page', () => {
    expect(heroPitchFor(2)).toBe(4);
    expect(heroPitchFor(3)).toBe(6);
    expect(heroPitchFor(4)).toBe(8);
  });

  it('sets pale windows on a deep desk', () => {
    expect(windowToneFor('deep')).toBe('pale');
    expect(windowToneFor('night')).toBe('night');
    expect(windowToneFor('pale')).toBe('pale');
  });
});
