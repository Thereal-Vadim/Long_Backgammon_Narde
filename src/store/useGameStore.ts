import { create } from 'zustand';
import type { GameState, Move } from '../game/types';
import { createInitialState, startTurn, makeMove, endTurn, passTurnIfBlocked } from '../game/engine';
import { getAvailableMoves } from '../game/rules';

const AUTO_ROLL_KEY = 'long-backgammon:autoRoll';

function readStoredAutoRoll(): boolean {
  try {
    return localStorage.getItem(AUTO_ROLL_KEY) === '1';
  } catch {
    return false;
  }
}

interface GameStore extends GameState {
  // Actions
  initGame: () => void;
  rollDice: () => void;
  finishRoll: () => void;
  attemptMove: (move: Move) => boolean;
  passTurn: () => void;
  getValidMoves: () => Move[];

  /** Roll dice automatically when a turn begins and no roll is pending. */
  autoRoll: boolean;
  setAutoRoll: (value: boolean) => void;
  
  // UI State (for highlights etc)
  selectedPoint: number | null;
  selectPoint: (index: number | null) => void;
  isRolling: boolean;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),
  
  selectedPoint: null,
  isRolling: false,
  autoRoll: typeof localStorage !== 'undefined' ? readStoredAutoRoll() : false,

  setAutoRoll: (value) => {
    try {
      localStorage.setItem(AUTO_ROLL_KEY, value ? '1' : '0');
    } catch {
      /* ignore quota / private mode */
    }
    set({ autoRoll: value });
  },

  initGame: () => {
    const { autoRoll } = get();
    set({ ...createInitialState(), selectedPoint: null, isRolling: false, autoRoll });
  },

  rollDice: () => {
    const state = get();
    // Нельзя бросать кубики, если игра закончена или еще есть несыгранные ходы или сейчас идет анимация
    if (state.winner || state.movesLeft.length > 0 || state.isRolling) return;
    
    set({ ...startTurn(state), isRolling: true });
  },

  finishRoll: () => set({ isRolling: false }),

  attemptMove: (move: Move) => {
    const state = get();
    try {
      let newState = makeMove(state, move);

      if (newState.winner) {
        set({ ...newState, selectedPoint: null });
        return true;
      }

      // Все кубики сыграны — передаём ход
      if (newState.movesLeft.length === 0) {
        set({ ...endTurn(newState), selectedPoint: null });
        return true;
      }

      // Остались кубики, но ни одного легального хода — пропускаем остаток хода
      newState = passTurnIfBlocked(newState);
      set({ ...newState, selectedPoint: null });
      return true;
    } catch (e) {
      console.warn("Move rejected:", e);
      return false;
    }
  },

  passTurn: () => {
    const state = get();
    if (!state.winner) {
      set({ ...endTurn(state), selectedPoint: null });
    }
  },

  getValidMoves: () => {
    return getAvailableMoves(get());
  },

  selectPoint: (index) => set({ selectedPoint: index }),
}));
