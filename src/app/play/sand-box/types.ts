import { ButtonGroupOption } from '../../../lib/relief';

export type SandScene = 'word' | 'hourglass';

/** Which way sand falls: down or up the stage. */
export type Gravity = 1 | -1;

export type SandSceneOption = ButtonGroupOption & { readonly value: SandScene };
