import { drawText, measureText } from '../core/font';
import { FONT_METRICS, ICON_SIZE } from '../core/constants';
import { PixelSize } from '../core/models';
import { IconName, icon } from '../core/icons';
import { Bitmap } from '../core/raster';
import { LARGEST_CLOCK } from './constants';
import { LockScreenLayout, LockScreenUser } from './models';
import { PasswordCheck, PasswordVerifier } from './types';

/** An empty expected password accepts anything typed, as long as something is. */
export function checkPassword(typed: string, expected: string): PasswordCheck {
  if (!typed) return 'empty';
  return !expected || typed === expected ? 'ok' : 'wrong';
}

/** What `verify` makes of a typed password. */
export async function verifiedPassword(
  verify: PasswordVerifier,
  user: LockScreenUser,
  typed: string,
): Promise<PasswordCheck> {
  if (!typed) return 'empty';
  try {
    return (await verify(user, typed)) ? 'ok' : 'wrong';
  } catch {
    return 'unknown';
  }
}

const passwordErrors: Record<PasswordCheck, string> = {
  ok: '',
  empty: 'Type a password.',
  wrong: 'Wrong password.',
  unknown: 'It could not be checked. Try again.',
};

export const passwordError = (check: PasswordCheck): string => passwordErrors[check];

/** The largest clock that leaves `others`, the height of everything else, on the screen. */
export function lockScreenLayout(
  time: string,
  pitch: number,
  others: number,
  room: PixelSize,
): LockScreenLayout {
  const width = measureText(time) * pitch;
  const height = FONT_METRICS.glyphHeight * pitch;
  for (let clock = LARGEST_CLOCK.clock; clock >= 1; clock--) {
    if (others + height * clock <= room.height && width * clock <= room.width) {
      return { clock, compact: false };
    }
  }
  return { clock: 1, compact: others + height > room.height };
}

export const sameLayout = (a: LockScreenLayout, b: LockScreenLayout): boolean =>
  a.clock === b.clock && a.compact === b.compact;

const AVATAR = 40;
const AVATAR_STROKE = 2;
const AVATAR_ICON_SCALE = 2;
const NAME_GAP = 5;
const TILE_PAD = 6;
const TILE_MIN_W = 64;
const FOCUS_RADIUS = 6;

/** An avatar: the person's icon, doubled, in a round frame; filled while pressed. */
export function avatarBitmap(avatar: IconName, pressed = false): Bitmap {
  const b = new Bitmap(AVATAR, AVATAR);
  const r = AVATAR / 2;
  if (pressed) b.disc(r, r, r);
  else b.ring(r, r, r, r - AVATAR_STROKE);
  const art = icon(avatar).scale(AVATAR_ICON_SCALE);
  const at = Math.floor((AVATAR - ICON_SIZE * AVATAR_ICON_SCALE) / 2);
  b.blit(art, at, at, pressed ? 'clear' : 'or');
  return b;
}

/** A person to choose on the lock screen: avatar, name beneath, and a focus ring round both. */
export function userTileBitmap(
  name: string,
  avatar: IconName,
  state: { pressed: boolean; focused: boolean },
): Bitmap {
  const nameW = measureText(name);
  const w = Math.max(TILE_MIN_W, nameW + TILE_PAD * 2);
  const h = TILE_PAD + AVATAR + NAME_GAP + FONT_METRICS.glyphHeight + TILE_PAD;
  const b = new Bitmap(w, h);
  b.blit(avatarBitmap(avatar, state.pressed), Math.floor((w - AVATAR) / 2), TILE_PAD);
  drawText(b, name, Math.floor((w - nameW) / 2), TILE_PAD + AVATAR + NAME_GAP);
  if (state.focused) b.frameRound(0, 0, w, h, FOCUS_RADIUS, 1);
  return b;
}
