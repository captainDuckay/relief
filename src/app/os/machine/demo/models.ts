import { LockScreenUser } from '../../../../lib/relief';
import {
  ChoiceRequest,
  FileRequest,
  PairingRequest,
  PasswordRequest,
  PermissionRequest,
  PrintRequest,
} from '../models';

export interface DemoUser extends Omit<LockScreenUser, 'password'> {
  /** Empty accepts anything. */
  readonly secret: string;
}

export type PasswordQuestion = Omit<PasswordRequest, 'kind' | 'id' | 'error' | 'checking'>;
export type ChoiceQuestion = Omit<ChoiceRequest, 'kind' | 'id'>;
export type PermissionQuestion = Omit<PermissionRequest, 'kind' | 'id'>;
export type PairingQuestion = Omit<PairingRequest, 'kind' | 'id'>;
export type PrintQuestion = Omit<PrintRequest, 'kind' | 'id'>;
export type FileQuestion = Omit<FileRequest, 'kind' | 'id'>;

/** What is in a text field, and the part of it that is selected. */
export interface FieldText {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}
