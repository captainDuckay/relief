import { ButtonGroupOption } from '../../../lib/relief';
import { MossRecipe } from './models';
import { MossKind } from './types';

export const MOSS_KINDS: readonly ButtonGroupOption[] = [
  { value: 'coral', label: 'Coral' },
  { value: 'maze', label: 'Maze' },
  { value: 'spots', label: 'Spots' },
];

export const RECIPES: Readonly<Record<MossKind, MossRecipe>> = {
  coral: { feed: 0.0545, wither: 0.062 },
  maze: { feed: 0.029, wither: 0.057 },
  spots: { feed: 0.0367, wither: 0.0649 },
};

export const MOSS_USES: readonly string[] = [
  'A face for every name',
  'Wallpaper that is never the same twice',
  'Old drafts, slowly overgrown',
];
