/* oxlint-disable */
/** The showcase page, which uses most of the library, to measure how much of it an engine can show. */
import type { Stage } from './stage/stage.ts';
import { boot as start } from './desk.ts';
import { Showcase } from '../../src/app/showcase/showcase';

export { Stage } from './stage/stage.ts';
export { kernels } from './kernels/kernels.ts';
export const boot = (stage: Stage) => start(stage, Showcase, 'app-showcase');
