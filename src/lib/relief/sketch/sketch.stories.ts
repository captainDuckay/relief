import preview from '../../../../.storybook/preview';
import { smoothStroke } from './functions';
import { ReliefSketch } from './sketch';

const wave = smoothStroke(
  Array.from({ length: 13 }, (_, i) => [8 + i * 9, 30 + Math.sin(i * 0.9) * 16] as const),
);
const loop = smoothStroke([
  [20, 40],
  [40, 10],
  [60, 40],
  [40, 52],
  [20, 40],
  [70, 20],
  [100, 44],
  [118, 14],
]);

const meta = preview.meta({
  title: 'Sketch',
  component: ReliefSketch,
  args: {
    strokes: [wave, loop],
    width: 130,
    height: 60,
    drawn: Infinity,
    pen: 2,
    framed: true,
    label: 'A wave and a loop',
  },
});

export const Drawn = meta.story();
export const HalfWay = meta.story({ args: { drawn: 180 } });
export const ThickPen = meta.story({ args: { pen: 4 } });
