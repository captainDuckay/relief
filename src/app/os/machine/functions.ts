import { DisplayMode, ProgramRule, WirelessNetwork } from './models';
import { ConnectionState, ProgramUse } from './types';

export const connectedNetwork = (networks: readonly WirelessNetwork[]): WirelessNetwork | null =>
  networks.find(({ state }) => state === 'connected') ?? null;

/** The items with one of them in a new state; only one can be connected when `alone`. */
export const withState = <T extends { readonly id: string; readonly state: ConnectionState }>(
  items: readonly T[],
  id: string,
  state: ConnectionState,
  alone = false,
): T[] =>
  items.map((item) => {
    if (item.id === id) return { ...item, state };
    return alone && state === 'connected' ? { ...item, state: 'disconnected' } : item;
  });

/** "2 h 5 min", or "40 min" under an hour. */
export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}

const changedRule = (
  rules: readonly ProgramRule[],
  program: string,
  change: (rule: ProgramRule) => ProgramRule,
): ProgramRule[] => rules.map((rule) => (rule.program.id === program ? change(rule) : rule));

export const withPermission = (
  rules: readonly ProgramRule[],
  program: string,
  use: ProgramUse,
  allowed: boolean,
): ProgramRule[] =>
  changedRule(rules, program, (rule) => ({
    ...rule,
    permissions: rule.permissions.map((permission) =>
      permission.use === use ? { ...permission, allowed } : permission,
    ),
  }));

export const withStart = (
  rules: readonly ProgramRule[],
  program: string,
  startsAtSignIn: boolean,
): ProgramRule[] => changedRule(rules, program, (rule) => ({ ...rule, startsAtSignIn }));

/** The size a display takes on the desk: its resolution, laid on its side when it is turned. */
export function displaySize({ resolution, rotation }: DisplayMode): {
  width: number;
  height: number;
} {
  const [width, height] = resolution.split('x').map(Number);
  return rotation % 180 ? { width: height, height: width } : { width, height };
}
