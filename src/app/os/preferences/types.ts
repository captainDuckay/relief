import { CommandId } from '../commands/types';

export type Density = 'dense' | 'standard' | 'large';

export type WallpaperPattern = 'plain' | 'dust' | 'light' | 'stripes' | 'gray';

/** Keys the person chose, by command; empty for a command that is to have none. */
export type ChosenKeys = Readonly<Partial<Record<CommandId, string>>>;
