/** On the root element. `relief.css` gives secondary text the full ink where it says `more`. */
export const CONTRAST_ATTRIBUTE = 'data-rl-contrast';

/**
 * Draws secondary text as dark as the rest, on every plane. Give the planes
 * themselves `contrast="high"`; the two together are the most Relief has.
 */
export function askForMoreContrast(more: boolean): void {
  if (more) document.documentElement.setAttribute(CONTRAST_ATTRIBUTE, 'more');
  else document.documentElement.removeAttribute(CONTRAST_ATTRIBUTE);
}
