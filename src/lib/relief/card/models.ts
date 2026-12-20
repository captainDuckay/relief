import { CardVariant } from './types';

/** Everything a card's frame is drawn from, its size in tiles. */
export interface CardFrame {
  readonly variant: CardVariant;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly closable: boolean;
}
