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

  // Удаляем использованный кубик
  const dieIndex = state.movesLeft.indexOf(move.dieValue);
  const newMovesLeft = [...state.movesLeft];
  newMovesLeft.splice(dieIndex, 1);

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
