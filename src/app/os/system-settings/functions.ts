import { RadioOption } from '../../../lib/relief';

/** Things with a name, as options to choose between. */
export const namedOptions = (
  things: readonly { readonly id: string; readonly name: string }[],
): RadioOption[] => things.map(({ id, name }) => ({ value: id, label: name }));
