import {
  ChoiceRequest,
  FileRequest,
  PairingRequest,
  PasswordRequest,
  PermissionRequest,
  PrintRequest,
} from './models';

export type ConnectionState = 'connected' | 'connecting' | 'disconnected';

/** What the software updates are doing. */
export type UpdateState = 'idle' | 'checking' | 'installing';

export type ProgramRequest =
  | PasswordRequest
  | ChoiceRequest
  | PermissionRequest
  | PairingRequest
  | PrintRequest
  | FileRequest;

/**
 * `move` follows the pointer until its button comes up. `front` is for a
 * program the person has just pointed to; any other can only want `attention`.
 */
export type WindowWish = 'move' | 'minimize' | 'fill' | 'back' | 'front';

/** Something of the person's that a program has to be allowed to use. */
export type ProgramUse = 'camera' | 'microphone' | 'location' | 'notifications';

/** Degrees clockwise. */
export type DisplayRotation = 0 | 90 | 180 | 270;

export type NightColoursWhen = 'never' | 'sunset' | 'always';
