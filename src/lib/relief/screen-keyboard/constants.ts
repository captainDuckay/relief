import { ScreenLayout } from './models';
import { KeyPicture } from './types';

export const KEY_GAP_TILES = 2;

/** The least a finger hits without looking, in CSS pixels. */
export const FINGER_PX = 44;

/** The lowest a key can be and still be drawn. */
export const MIN_KEY_HEIGHT_TILES = 18;

/** How much wider than high a key may get. */
export const WIDEST_KEY = 1.6;

/** Milliseconds a key is held before it repeats, and between repeats. */
export const REPEAT_DELAY = 450;
export const REPEAT_INTERVAL = 60;

const NARROW = {
  letters: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
  marks: ',.?',
  shiftedMarks: ';:!',
};

const WIDE = {
  signs: ['1234567890+', '@#$%&*()"€£', "!~=/:;'"],
  moreSigns: ['[]{}<>^~`|\\', '_§°•¿¡«»…–—', '·×≠„“”’'],
  marks: ',.-?',
  shiftedMarks: ';:_!',
};

const NORDIC_THIRD_ROW = 'zxcvbnm';

/** The keyboard of each layout, by the id the computer gives it. */
export const SCREEN_LAYOUTS: Readonly<Partial<Record<string, ScreenLayout>>> = {
  us: {
    ...NARROW,
    signs: ['1234567890', '@#$%&*()"', "!-+=/:'"],
    moreSigns: ['[]{}<>^~`|', '\\_;€£§°•¿', '¡«»…–—·'],
  },
  gb: {
    ...NARROW,
    signs: ['1234567890', '@#£%&*()"', "!-+=/:'"],
    moreSigns: ['[]{}<>^~`|', '\\_;€$§°•¿', '¡«»…–—·'],
  },
  dk: { ...WIDE, letters: ['qwertyuiopå', 'asdfghjklæø', NORDIC_THIRD_ROW] },
  no: { ...WIDE, letters: ['qwertyuiopå', 'asdfghjkløæ', NORDIC_THIRD_ROW] },
  se: { ...WIDE, letters: ['qwertyuiopå', 'asdfghjklöä', NORDIC_THIRD_ROW] },
};

export const KEY_PICTURES: Readonly<Record<KeyPicture, readonly string[]>> = {
  backspace: [
    '....##########',
    '...###########',
    '..###......###',
    '.###.##..##.##',
    '###...####..##',
    '##.....##...##',
    '###...####..##',
    '.###.##..##.##',
    '..###......###',
    '...###########',
    '....##########',
  ],
  enter: [
    '...........##',
    '...........##',
    '...##......##',
    '..###......##',
    '.###.......##',
    '#############',
    '#############',
    '.###.........',
    '..###........',
    '...##........',
  ],
  hide: [
    '##################',
    '##################',
    '##..............##',
    '##.##.##.##.##..##',
    '##..............##',
    '##..##########..##',
    '##..............##',
    '##################',
    '.......####.......',
    '........##........',
  ],
};
