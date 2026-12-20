import { IconName } from '../core/icons';

export interface SearchSuggestion {
  readonly label: string;
  readonly icon?: IconName;
  /** Shown right-aligned and quieter, for example where it lives. */
  readonly detail?: string;
}
