import { IconName } from '../core/icons';

/** Something that can be done about a notification. */
export interface NotificationAction {
  readonly id: string;
  /** A verb: "Restart". */
  readonly label: string;
}

/** An action that was pressed, and on which notification. */
export interface NotificationActed {
  readonly id: string;
  readonly action: string;
}

export interface ReliefNotification {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
  readonly icon?: IconName;
  /** Small text at the top right, such as "now". */
  readonly time?: string;
  /** The address of the icon of the program it comes from, shown as it is in place of `icon`. */
  readonly picture?: string;
  /** Buttons under the text. */
  readonly actions?: readonly NotificationAction[];
  /** Pressing the card itself does something too, such as showing the message it tells of. */
  readonly opens?: boolean;
  /** Seconds before it leaves by itself, in place of what all others get; 0 keeps it. */
  readonly seconds?: number;
  /** It cannot be missed: it stays until it is dismissed, and is announced at once. */
  readonly urgent?: boolean;
}
