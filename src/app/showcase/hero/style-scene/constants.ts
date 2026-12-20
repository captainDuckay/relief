import { MenuItem } from '../../../../lib/relief';

export const INVERSE_STYLE = 'inverse';

export const STYLE_ITEMS: readonly MenuItem[] = [
  { value: 'plain', label: 'Plain text', checked: true },
  { value: 'underline', label: 'Underline' },
  { value: INVERSE_STYLE, label: 'Inverse' },
  { divider: true },
  { value: 'fat', label: 'Fat bits' },
];
