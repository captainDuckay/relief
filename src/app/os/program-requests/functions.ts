import { IconName } from '../../../lib/relief';
import { PermissionRequest } from '../machine/models';
import { ProgramRequest, ProgramUse } from '../machine/types';
import { PermissionWords } from './models';

const USES: Readonly<Record<ProgramUse, { icon: IconName; wish: string; means: string }>> = {
  camera: {
    icon: 'camera',
    wish: 'use the camera',
    means: 'It sees what the camera sees until you close it.',
  },
  microphone: {
    icon: 'microphone',
    wish: 'use the microphone',
    means: 'It hears what is said near the computer until you close it.',
  },
  location: {
    icon: 'location',
    wish: 'know where you are',
    means: 'It learns where the computer is.',
  },
  notifications: {
    icon: 'bell',
    wish: 'send notifications',
    means: 'It can tell you things while you do something else.',
  },
};

/** What the desktop says when a program wants to use something. */
export function permissionWords({ program, use, reason }: PermissionRequest): PermissionWords {
  const { icon, wish, means } = USES[use];
  return {
    title: `Let ${program.name} ${wish}?`,
    message: means,
    detail: reason ? `${program.name} says: ${reason}` : '',
    icon,
  };
}

/** The request when it is of this kind, otherwise the last one that was. */
export const lastOfKind = <K extends ProgramRequest['kind']>(
  kind: K,
  request: ProgramRequest | null,
  last: Extract<ProgramRequest, { kind: K }> | null,
): Extract<ProgramRequest, { kind: K }> | null =>
  request?.kind === kind ? (request as Extract<ProgramRequest, { kind: K }>) : last;
