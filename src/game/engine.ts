import type { BoardState, GameState, Move } from './types';
import { getAvailableMoves, isValidMove } from './rules';
import { getInitialMoves, rollDice } from './dice';
import { CHECKERS_PER_PLAYER, WHITE_HEAD, BLACK_HEAD, BEAR_OFF_INDEX } from './constants';

export function createInitialState(): GameState {
  const board: BoardState = Array(24).fill(null).map(() => ({ player: null, count: 0 }));
  
  // Установка стартовых позиций (Голова)
  board[WHITE_HEAD] = { player: 'white', count: CHECKERS_PER_PLAYER };
  board[BLACK_HEAD] = { player: 'black', count: CHECKERS_PER_PLAYER };

  return {
    board,
    turn: 'white', // White always starts in this implementation (or can be decided by initial roll)
    dice: [],
    movesLeft: [],
    whiteHeadMoves: 0,
    blackHeadMoves: 0,
    isFirstTurn: { white: true, black: true },
    whiteOff: 0,
    blackOff: 0,
    winner: null,
  };
}

export function startTurn(state: GameState, customDice?: [number, number]): GameState {
  const newDice = customDice || rollDice();
  const movesLeft = getInitialMoves(newDice);

  // Сброс счетчика головы в начале хода
  const whiteHeadMoves = state.turn === 'white' ? 0 : state.whiteHeadMoves;
  const blackHeadMoves = state.turn === 'black' ? 0 : state.blackHeadMoves;

  const newState = {
    ...state,
    dice: newDice,
    movesLeft,
    whiteHeadMoves,
    blackHeadMoves,
  };

  // Если нет доступных ходов, автоматически передаем ход (логика автоскипа)
  if (getAvailableMoves(newState).length === 0) {
    return endTurn(newState);
  }

  return newState;
}

export function makeMove(state: GameState, move: Move): GameState {
  if (!isValidMove(state, move)) {
    throw new Error('Invalid move');
  }

  const newBoard = state.board.map(p => ({ ...p }));
  
  // Убираем шашку с исходной точки
  newBoard[move.from].count--;
  if (newBoard[move.from].count === 0) {
    newBoard[move.from].player = null;
  }

  let newWhiteOff = state.whiteOff;
  let newBlackOff = state.blackOff;

  // Если это не сброс, ставим шашку на новую точку
  if (move.to !== BEAR_OFF_INDEX) {
    newBoard[move.to].player = move.player;
    newBoard[move.to].count++;
  } else {
    // Увеличиваем счетчик сброшенных шашек
    if (move.player === 'white') newWhiteOff++;
    else newBlackOff++;
  }

  // Обновляем счетчик снятых с головы
  let newWhiteHeadMoves = state.whiteHeadMoves;
  let newBlackHeadMoves = state.blackHeadMoves;
  
  if (move.player === 'white' && move.from === WHITE_HEAD) {
    newWhiteHeadMoves++;
  }
  if (move.player === 'black' && move.from === BLACK_HEAD) {
    newBlackHeadMoves++;
  }

  const newMovesLeft = [...state.movesLeft];
  if (move.combined) {
    const uniq = Array.from(new Set(newMovesLeft));
    if (uniq.length === 1) {
      const d = uniq[0];
      const i0 = newMovesLeft.indexOf(d);
      newMovesLeft.splice(i0, 1);
      const i1 = newMovesLeft.indexOf(d);
      newMovesLeft.splice(i1, 1);
    } else {
      const a = uniq[0];
      const b = uniq[1];
      const i0 = newMovesLeft.indexOf(a);
      newMovesLeft.splice(i0, 1);
      const i1 = newMovesLeft.indexOf(b);
      newMovesLeft.splice(i1, 1);
    }
  } else {
    const dieIndex = newMovesLeft.indexOf(move.dieValue);
    newMovesLeft.splice(dieIndex, 1);
  }

  // Проверка на победу
  let winner = state.winner;
  if (newWhiteOff === CHECKERS_PER_PLAYER) winner = 'white';
  if (newBlackOff === CHECKERS_PER_PLAYER) winner = 'black';

  const newState: GameState = {
    ...state,
    board: newBoard,
    movesLeft: newMovesLeft,
    whiteHeadMoves: newWhiteHeadMoves,
    blackHeadMoves: newBlackHeadMoves,
    whiteOff: newWhiteOff,
    blackOff: newBlackOff,
    winner,
  };

  return newState;
}

/**
 * If dice remain but no legal move exists (e.g. after playing part of the roll),
 * the rest of the turn is forfeited and the opponent plays.
 */
export function passTurnIfBlocked(state: GameState): GameState {
  if (state.winner) return state;
  if (state.movesLeft.length === 0) return state;
  if (getAvailableMoves(state).length === 0) {
    return endTurn(state);
  }
  return state;
}

export function endTurn(state: GameState): GameState {
  // Сбрасываем флаг первого хода после его завершения
  const newIsFirstTurn = { ...state.isFirstTurn };
  newIsFirstTurn[state.turn] = false;

  return {
    ...state,
    turn: state.turn === 'white' ? 'black' : 'white',
    dice: [],
    movesLeft: [],
    isFirstTurn: newIsFirstTurn,
  };
}
