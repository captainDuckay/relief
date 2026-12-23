import { MenuItem } from '../../../lib/relief';
import { KeyboardLayout } from '../machine/models';

/** The layout after this one, the first again after the last. */
export const nextLayout = (layouts: readonly KeyboardLayout[], current: string): string => {
  const at = layouts.findIndex(({ id }) => id === current);
  return layouts[(at + 1) % layouts.length]?.id ?? current;
};

export const layoutMenu = (layouts: readonly KeyboardLayout[], current: string): MenuItem[] =>
  layouts.map(({ id, name }) => ({ value: id, label: name, checked: id === current }));
