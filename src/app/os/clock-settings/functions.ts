import { RadioOption } from '../../../lib/relief';

/** A time zone by its city: "America/New_York" is "New York". */
export const zoneOption = (zone: string): RadioOption => ({
  value: zone,
  label: (zone.split('/').at(-1) ?? zone).replaceAll('_', ' '),
});
