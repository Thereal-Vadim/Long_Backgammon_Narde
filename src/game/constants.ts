import type { PlayerColor } from './types';

export const NUM_POINTS = 24;
export const CHECKERS_PER_PLAYER = 15;

export const WHITE_HEAD = 23;
export const BLACK_HEAD = 11;

// The sequence of points a player travels through.
// The game board is indices 0-23.
// White travels 23 -> 22 -> ... -> 0
export const WHITE_PATH = Array.from({ length: NUM_POINTS }, (_, i) => 23 - i);

// Black travels 11 -> 10 -> ... -> 0 -> 23 -> 22 -> ... -> 12
export const BLACK_PATH = [
  ...Array.from({ length: 12 }, (_, i) => 11 - i),
  ...Array.from({ length: 12 }, (_, i) => 23 - i),
];

export const PATHS: Record<PlayerColor, number[]> = {
  white: WHITE_PATH,
  black: BLACK_PATH,
};

// Target index representing bearing off the board
export const BEAR_OFF_INDEX = -1;
