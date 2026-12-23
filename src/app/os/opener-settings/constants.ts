import { ProgramUse } from '../machine/types';

export const USE_LABELS: Readonly<Record<ProgramUse, string>> = {
  camera: 'Camera',
  microphone: 'Microphone',
  location: 'Where you are',
  notifications: 'Notifications',
};
