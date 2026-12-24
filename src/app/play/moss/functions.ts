import { Bitmap, PixelPoint, PixelSize, QUIET_INK } from '../../../lib/relief';
import { largestWord } from '../functions';
import { Culture, MossRecipe } from './models';

const FOOD_SPREAD = 1;
const MOSS_SPREAD = 0.5;
const BESIDE = 0.2;
const DIAGONAL = 0.05;

const PLANTED_FOOD = 0.4;
const PLANTED_MOSS = 0.5;
const PLANT_RADIUS = 3;

const THICK = 0.22;
const THIN = 0.13;

function bareCulture({ width, height }: PixelSize): Culture {
  const size = width * height;
  return {
    width,
    height,
    food: new Float32Array(size).fill(1),
    moss: new Float32Array(size),
    spareFood: new Float32Array(size),
    spareMoss: new Float32Array(size),
  };
}

/** Moss sown in the shape of a word. */
export function sowWord(word: string, stage: PixelSize): Culture {
  const culture = bareCulture(stage);
  const letters = largestWord(word, stage.width * 0.6, stage.height * 0.4);
  const left = Math.floor((stage.width - letters.width) / 2);
  const top = Math.floor((stage.height - letters.height) / 2);
  for (let y = 0; y < letters.height; y++) {
    for (let x = 0; x < letters.width; x++) {
      const i = (top + y) * stage.width + left + x;
      if (!letters.get(x, y) || left + x < 0 || left + x >= stage.width) continue;
      culture.food[i] = PLANTED_FOOD;
      culture.moss[i] = PLANTED_MOSS;
    }
  }
  return culture;
}

export function plant(culture: Culture, path: readonly PixelPoint[]): Culture {
  const { width, height } = culture;
  const food = culture.food.slice();
  const moss = culture.moss.slice();
  for (const point of path) {
    for (let dy = -PLANT_RADIUS; dy <= PLANT_RADIUS; dy++) {
      for (let dx = -PLANT_RADIUS; dx <= PLANT_RADIUS; dx++) {
        const [x, y] = [point.x + dx, point.y + dy];
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        food[y * width + x] = PLANTED_FOOD;
        moss[y * width + x] = PLANTED_MOSS;
      }
    }
  }
  return { ...culture, food, moss };
}

/**
 * One step of a Gray-Scott reaction: moss eats food and spreads, food flows
 * back in. The stage wraps round, so nothing grows against an edge.
 */
function growOnce(culture: Culture, { feed, wither }: MossRecipe): Culture {
  const { width, height, food, moss, spareFood, spareMoss } = culture;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const above = ((y + height - 1) % height) * width;
    const below = ((y + 1) % height) * width;
    for (let x = 0; x < width; x++) {
      const left = x ? x - 1 : width - 1;
      const right = x === width - 1 ? 0 : x + 1;
      const i = row + x;
      const f = food[i];
      const m = moss[i];
      const foodAround =
        BESIDE * (food[row + left] + food[row + right] + food[above + x] + food[below + x]) +
        DIAGONAL *
          (food[above + left] + food[above + right] + food[below + left] + food[below + right]);
      const mossAround =
        BESIDE * (moss[row + left] + moss[row + right] + moss[above + x] + moss[below + x]) +
        DIAGONAL *
          (moss[above + left] + moss[above + right] + moss[below + left] + moss[below + right]);
      const eaten = f * m * m;
      spareFood[i] = f + FOOD_SPREAD * (foodAround - f) - eaten + feed * (1 - f);
      spareMoss[i] = m + MOSS_SPREAD * (mossAround - m) + eaten - (feed + wither) * m;
    }
  }
  return { width, height, food: spareFood, moss: spareMoss, spareFood: food, spareMoss: moss };
}

/** Lets a culture grow. It works in place: only the culture it returns is still good. */
export function grow(culture: Culture, recipe: MossRecipe, steps: number): Culture {
  let grown = culture;
  for (let step = 0; step < steps; step++) grown = growOnce(grown, recipe);
  return grown;
}

/** Thick moss is full ink, its thin edge quiet ink. */
export function drawMoss({ width, height, moss }: Culture): Bitmap {
  const bitmap = new Bitmap(width, height);
  moss.forEach((thickness, i) => {
    bitmap.data[i] = thickness > THICK ? 1 : thickness > THIN ? QUIET_INK : 0;
  });
  return bitmap;
}
