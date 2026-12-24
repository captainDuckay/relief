import { RECIPES } from './constants';
import { drawMoss, grow, plant, sowWord } from './functions';

const stage = { width: 80, height: 60 };

describe('moss', () => {
  it.each(['coral', 'maze', 'spots'] as const)('spreads %s out from a word', (kind) => {
    const sown = drawMoss(sowWord('Ada', stage)).litCount();
    const grown = drawMoss(grow(sowWord('Ada', stage), RECIPES[kind], 2500)).litCount();
    expect(grown).toBeGreaterThan(sown);
    expect(grown).toBeLessThan(stage.width * stage.height);
  });

  it('grows the same pattern from the same name, and another from another', () => {
    const face = (name: string) =>
      drawMoss(grow(sowWord(name, stage), RECIPES.coral, 800)).data.join('');
    expect(face('Ada')).toBe(face('Ada'));
    expect(face('Ada')).not.toBe(face('Ida'));
  });

  it('plants nothing outside the stage', () => {
    const planted = plant(sowWord('', stage), [{ x: 0, y: 0 }]);
    expect(drawMoss(planted).litCount()).toBe(16);
  });
});
