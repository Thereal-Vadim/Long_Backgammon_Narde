import { create } from 'zustand';
import type { GameState, Move } from '../game/types';
import { createInitialState, startTurn, makeMove, endTurn } from '../game/engine';
import { getAvailableMoves } from '../game/rules';

interface GameStore extends GameState {
  // Actions
  initGame: () => void;
  rollDice: () => void;
  finishRoll: () => void;
  attemptMove: (move: Move) => boolean;
  passTurn: () => void;
  getValidMoves: () => Move[];
  
  // UI State (for highlights etc)
  selectedPoint: number | null;
  selectPoint: (index: number | null) => void;
  isRolling: boolean;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),
  
  selectedPoint: null,
  isRolling: false,

  initGame: () => {
    set({ ...createInitialState(), selectedPoint: null, isRolling: false });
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
      const newState = makeMove(state, move);
      
      // Auto-end turn if no moves left
      if (newState.movesLeft.length === 0 && !newState.winner) {
        set({ ...endTurn(newState), selectedPoint: null });
      } else {
        // Очищаем выделение после успешного хода
        set({ ...newState, selectedPoint: null });
      }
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
