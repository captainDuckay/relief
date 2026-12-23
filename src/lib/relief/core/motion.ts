/** On the root element; the CSS of `relief.css` stops every animation where it says `less`. */
const MOTION_ATTRIBUTE = 'data-rl-motion';
const LESS_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Whether things should be put where they go instead of travelling there:
 * the app asked for it with `askForLessMotion`, or the computer does.
 */
export const lessMotion = (): boolean =>
  document.documentElement.getAttribute(MOTION_ATTRIBUTE) === 'less' ||
  (typeof matchMedia !== 'undefined' && matchMedia(LESS_MOTION_QUERY).matches);

/** Stops the movement of everything in Relief, or goes back to what the computer asks for. */
export function askForLessMotion(less: boolean): void {
  if (less) document.documentElement.setAttribute(MOTION_ATTRIBUTE, 'less');
  else document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
}
