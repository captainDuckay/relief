import { drawButton } from '../button/functions';
import { drawCheckbox } from '../checkbox/functions';
import { drawChip } from '../chip/functions';
import { drawRadioOption } from '../radio/functions';
import { drawLeadHalf } from '../split-button/functions';
import { drawSwitch } from '../switch/functions';
import { fieldHeight, fieldInsets, textFieldBitmap } from '../text-field/functions';
import { QUIET_INK } from './constants';
import { textBitmap } from './font';
import { Bitmap } from './raster';

const label = 'Select All';
const disabled = {
  label,
  icon: null,
  size: 'md',
  pressed: false,
  hovered: false,
  focusVisible: false,
  disabled: true,
} as const;

const drawings: Record<string, () => Bitmap> = {
  'an outlined button': () => drawButton({ ...disabled, variant: 'outlined' }),
  'a tonal button': () => drawButton({ ...disabled, variant: 'tonal' }),
  'a text button': () => drawButton({ ...disabled, variant: 'text' }),
  'an outlined split button': () => drawLeadHalf({ ...disabled, variant: 'outlined' }),
  'a tonal split button': () => drawLeadHalf({ ...disabled, variant: 'tonal' }),
  'an unselected chip': () => drawChip({ ...disabled, selected: false }),
  'a checked checkbox': () => drawCheckbox({ ...disabled, checked: true, indeterminate: false }),
  'a chosen radio option': () => drawRadioOption({ ...disabled, checked: true }),
  'a switch that is on': () => drawSwitch({ ...disabled, travel: 1 }),
  'a text field': () =>
    textFieldBitmap({
      ...disabled,
      label: '',
      text: label,
      placeholder: '',
      support: '',
      width: 170,
      height: fieldHeight(false),
      insets: fieldInsets(false, false),
      search: false,
      error: false,
      focused: false,
      clearBox: false,
      caretOn: false,
      lift: 1,
      scroll: 0,
      selection: [0, 0],
    }),
};

describe('disabled text', () => {
  it.each(Object.entries(drawings))('keeps every pixel in quiet ink on %s', (_, draw) => {
    const quiet = draw().data.filter((value) => value === QUIET_INK);
    expect(quiet.length).toBe(textBitmap(label).litCount());
  });
});
