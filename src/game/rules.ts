import type { BoardState, GameState, Move, PlayerColor } from './types';
import { PATHS, WHITE_HEAD, BLACK_HEAD, BEAR_OFF_INDEX } from './constants';

/**
 * Checks if all of a player's checkers are in the home quadrant (last 6 points).
 */
export function canBearOff(board: BoardState, player: PlayerColor): boolean {
  const path = PATHS[player];
  const homePoints = path.slice(18, 24); // Last 6 points

  for (let i = 0; i < 24; i++) {
    if (board[i].player === player) {
      if (!homePoints.includes(i)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Gets the next point index for a given move distance.
 * Returns BEAR_OFF_INDEX if the move goes off the board and bearing off is allowed.
 * Returns null if the move overshoots unnecessarily (exact bear off not always required in long backgammon, but you can only bear off from the exact distance or if no checkers are further back).
 */
export function getDestination(
  board: BoardState,
  player: PlayerColor,
  from: number,
  dieValue: number
): number | null {
  const path = PATHS[player];
  const currentIndex = path.indexOf(from);
  
  if (currentIndex === -1) return null;

  const targetIndex = currentIndex + dieValue;

  if (targetIndex < 24) {
    return path[targetIndex];
  }

  // Handle bearing off
  if (canBearOff(board, player)) {
    // If exact roll
    if (targetIndex === 24) return BEAR_OFF_INDEX;

    // If overshooting, check if there are any checkers further back.
    // In Long Backgammon, you can use a higher die to bear off a checker 
    // ONLY IF there are no checkers further away from the end.
    const hasCheckersFurtherBack = path.slice(18, currentIndex).some(
      (pointIdx) => board[pointIdx].player === player
    );

    if (!hasCheckersFurtherBack) {
      return BEAR_OFF_INDEX;
    }
  }

  return null;
}

/**
 * Total steps when playing two dice as a single move: both dice from a non-double roll,
 * or any two equal dice still available on a double roll.
 */
export function getCombinedDieTotal(movesLeft: number[]): number | null {
  if (movesLeft.length < 2) return null;
  const uniq = Array.from(new Set(movesLeft));
  if (uniq.length === 1) return movesLeft[0] * 2;
  if (movesLeft.length === 2 && uniq.length === 2) return movesLeft[0] + movesLeft[1];
  return null;
}

/**
 * Validates if a block of 6 is legal.
 * A block of 6 is ILLEGAL if there is NO opponent checker ahead of it.
 */
export function isSixPrimeLegal(board: BoardState, player: PlayerColor, opponentOffCount: number): boolean {
  const path = PATHS[player];
  const opponent = player === 'white' ? 'black' : 'white';
  const oppPath = PATHS[opponent];

  // Find all consecutive blocks of 6 or more
  let currentBlock = 0;
  
  for (let i = 0; i < 24; i++) {
    const pointIdx = path[i];
    if (board[pointIdx].player === player) {
      currentBlock++;
      if (currentBlock >= 6) {
        // We found a block of at least 6.
        // Check if there is an opponent checker strictly ahead of THIS block.
        // The block spans from path[i - currentBlock + 1] to path[i].
        // "Ahead" means its index in the opponent's path is GREATER than 
        // the index of the block's end (or start?) in the opponent's path.
        // Let's find the position of the block in opponent's path.
        
        // Actually, the simplest check is: are ALL opponent's checkers behind the block?
        // Let's iterate all opponent checkers. Is at least one ahead?
        let hasOpponentAhead = opponentOffCount > 0;
        
        for (let oppIdx = 0; oppIdx < 24; oppIdx++) {
          const checkPoint = oppPath[oppIdx];
          if (board[checkPoint].player === opponent) {
            // Where is this block relative to oppIdx?
            // The block prevents opponent from moving. So the block is "in front" of the opponent.
            // If oppIdx > the block's position in oppPath, then this checker has already passed the block.
            
            // To be precise: The block occupies some points.
            // Find the highest index of the block points in oppPath.
            // If there's an opponent checker whose oppIdx > highest index of the block points in oppPath, it has passed the block.
            let maxBlockIndexInOppPath = -1;
            for (let b = 0; b < currentBlock; b++) {
              const bPoint = path[i - b];
              const bIndexInOppPath = oppPath.indexOf(bPoint);
              if (bIndexInOppPath > maxBlockIndexInOppPath) {
                maxBlockIndexInOppPath = bIndexInOppPath;
              }
            }

            if (oppIdx > maxBlockIndexInOppPath) {
              hasOpponentAhead = true;
              break;
            }
          }
        }

        if (!hasOpponentAhead) {
          return false; // Illegal block found
        }
      }
    } else {
      currentBlock = 0;
    }
  }

  return true;
}

export function isValidMove(state: GameState, move: Move): boolean {
  if (state.turn !== move.player) return false;

  const combinedTotal = move.combined ? getCombinedDieTotal(state.movesLeft) : null;
  if (move.combined) {
    if (combinedTotal === null || combinedTotal !== move.dieValue) return false;
  } else if (!state.movesLeft.includes(move.dieValue)) {
    return false;
  }

  const point = state.board[move.from];
  if (point.player !== move.player || point.count === 0) return false;

  const target = getDestination(state.board, move.player, move.from, move.dieValue);
  if (target === null) return false;
  if (target !== move.to) return false;

  // Check destination vacancy (single-color rule)
  if (target !== BEAR_OFF_INDEX) {
    const targetPoint = state.board[target];
    if (targetPoint.player !== null && targetPoint.player !== move.player) {
      return false;
    }
  }

  // Head rule
  const headIndex = move.player === 'white' ? WHITE_HEAD : BLACK_HEAD;
  if (move.from === headIndex) {
    const headMovesMade = move.player === 'white' ? state.whiteHeadMoves : state.blackHeadMoves;
    
    // Check exception: first turn, doubles of 6, 4, 3 allows 2 head moves
    const isFirstTurn = state.isFirstTurn[move.player];
    // Actually, "first turn" exception applies if rolling 6-6, 4-4, 3-3 on your first throw.
    const isExceptionRoll = 
      state.dice.length >= 2 && 
      state.dice[0] === state.dice[1] && 
      (state.dice[0] === 6 || state.dice[0] === 4 || state.dice[0] === 3);

    const maxHeadMoves = (isFirstTurn && isExceptionRoll) ? 2 : 1;

    if (headMovesMade >= maxHeadMoves) {
      return false;
    }
  }

  // Simulate move to check Six-Prime rule
  const simulatedBoard = state.board.map(p => ({ ...p }));
  simulatedBoard[move.from].count--;
  if (simulatedBoard[move.from].count === 0) {
    simulatedBoard[move.from].player = null;
  }
  
  if (target !== BEAR_OFF_INDEX) {
    simulatedBoard[target].player = move.player;
    simulatedBoard[target].count++;
  }

  const opponentOffCount = move.player === 'white' ? state.blackOff : state.whiteOff;
  if (!isSixPrimeLegal(simulatedBoard, move.player, opponentOffCount)) {
    return false;
  }

  return true;
}

/**
 * Returns all possible valid moves for the current state.
 */
export function getAvailableMoves(state: GameState): Move[] {
  const moves: Move[] = [];
  const player = state.turn;

  // Deduplicate die values to avoid returning duplicate moves for doubles
  const uniqueDice = Array.from(new Set(state.movesLeft));

  const combined = getCombinedDieTotal(state.movesLeft);

  for (let i = 0; i < 24; i++) {
    const point = state.board[i];
    if (point.player === player && point.count > 0) {
      for (const dieValue of uniqueDice) {
        const to = getDestination(state.board, player, i, dieValue);
        if (to !== null) {
          const move: Move = { player, from: i, to, dieValue };
          if (isValidMove(state, move)) {
            moves.push(move);
          }
        }
      }
      if (combined !== null) {
        const to = getDestination(state.board, player, i, combined);
        if (to !== null) {
          const move: Move = { player, from: i, to, dieValue: combined, combined: true };
          if (isValidMove(state, move)) {
            moves.push(move);
          }
        }
      }
    }
  }

  return moves;
}
