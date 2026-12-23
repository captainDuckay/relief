import { IconName } from '../../../lib/relief';

/** The words and the icon a permission is asked for with. */
export interface PermissionWords {
  readonly title: string;
  readonly message: string;
  readonly detail: string;
  readonly icon: IconName;
}
