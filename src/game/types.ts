export type PlayerColor = 'white' | 'black';

export interface Point {
  player: PlayerColor | null;
  count: number;
}

export type BoardState = Point[]; // Length 24

export interface Move {
  player: PlayerColor;
  from: number; // 0-23
  to: number; // 0-23. For bear-off, we can use a special value like -1 or 24.
  dieValue: number; // The die value used for this move
}

export interface GameState {
  board: BoardState;
  turn: PlayerColor;
  dice: number[]; // The original roll, e.g., [3, 4] or [5, 5]
  movesLeft: number[]; // Remaining dice values to play, e.g., [3, 4] or [5, 5, 5, 5]
  whiteHeadMoves: number; // Number of checkers removed from head this turn
  blackHeadMoves: number;
  isFirstTurn: Record<PlayerColor, boolean>; // Tracks if it's the very first turn for each player
  whiteOff: number; // Number of white checkers borne off
  blackOff: number; // Number of black checkers borne off
  winner: PlayerColor | null;
}
