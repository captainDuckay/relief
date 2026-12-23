/** A menu's trigger: a title in a menu bar, or a framed button with a chevron. */
export type MenuVariant = 'bar' | 'button';

/** A keyboard move through a menu's enabled items. */
export type MenuMove = 'next' | 'previous' | 'first' | 'last';

/** How focus leaves an open menu panel without a choice. */
export type MenuDismissal = 'escape' | 'tab';

/** The side of its trigger a menu's panel lines up with. */
export type MenuAlign = 'start' | 'end';

/** Where a menu's panel opens: `above` for a menu at the bottom of the screen. */
export type MenuSide = 'below' | 'above';
