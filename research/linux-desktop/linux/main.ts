/* oxlint-disable */
import { boot as start } from '../desk.ts';
import type { Stage } from '../stage/stage.ts';
import { Shell } from './shell';

export { Stage } from '../stage/stage.ts';
export { dirty } from '../stage/dom.ts';
export { applications, server } from './applications';
export const boot = (stage: Stage) => start(stage, Shell);
export { kernels } from '../kernels/kernels.ts';
