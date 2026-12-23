/** Shift for the next letter only, or until it is pressed again. */
export type ShiftState = 'off' | 'once' | 'locked';

/** What the keys show: letters, or numbers and signs. */
export type KeyboardLayer = 'letters' | 'signs';

/** What a key does besides typing its name. */
export type KeyAction = 'type' | 'shift' | 'layer' | 'hide';

export type KeyPicture = 'backspace' | 'enter' | 'hide';
