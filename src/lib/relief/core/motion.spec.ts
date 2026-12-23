import { askForLessMotion, lessMotion } from './motion';

describe('less motion', () => {
  afterEach(() => askForLessMotion(false));

  it('is off until the app asks for it, and off again after', () => {
    expect(lessMotion()).toBe(false);
    askForLessMotion(true);
    expect(lessMotion()).toBe(true);
    askForLessMotion(false);
    expect(lessMotion()).toBe(false);
  });
});
