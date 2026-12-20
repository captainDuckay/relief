/** The native input types a text field draws faithfully. */
export type TextFieldType = 'text' | 'password' | 'email' | 'search' | 'url' | 'tel';

/**
 * `outlined` has a label that climbs into the border; `search` is a raised
 * pill with a magnifier, a placeholder instead of a label, and a clear box.
 */
export type TextFieldVariant = 'outlined' | 'search';

/** A selection as character indices, start then end; equal when it is a caret. */
export type TextSelection = readonly [number, number];
