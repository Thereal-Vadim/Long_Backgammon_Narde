import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Point, Text, type FederatedPointerEvent } from 'pixi.js';
import gsap from 'gsap';
import { useGameStore } from './store/useGameStore';
import { Board } from './pixi/Board';
import { Checker } from './pixi/Checker';
import { DiceVisual } from './pixi/DiceVisual';
import { HighlightLayer } from './pixi/HighlightLayer';
import { HUD } from './components/HUD';
import { getAvailableMoves } from './game/rules';
import type { Move, BoardState, GameState, PlayerColor } from './game/types';

import type { BoardLayout } from './pixi/Board';

import { BEAR_OFF_INDEX } from './game/constants';
import { getDiceVisualAlphas } from './game/dice';

const stackCountLabel = (pointIndex: number) => `stack-count-${pointIndex}`;

function relayoutSourceStackAfterLift(
  layer: Container,
  boardScene: Board,
  pointIndex: number,
  board: BoardState,
  flying: Checker,
  selectedPoint: number | null,
  duration = 0.28
) {
  const pos = boardScene.layout.pointPositions[pointIndex];
  const fromPoint = board[pointIndex];
  const newCount = Math.max(0, fromPoint.count - 1);
  const checkerRadius = boardScene.layout.pointPositions[0].width * 0.42;
  const maxLooseStack = 5;
  const visualSpacing =
    newCount > maxLooseStack
      ? Math.min(
          checkerRadius * 1.85,
          (pos.height - checkerRadius * 2 - 8) / Math.max(1, newCount - 1)
        )
      : checkerRadius * 1.85;

  const remaining = layer.children.filter((c) => {
    if (c === flying) return false;
    const label = typeof c.label === 'string' ? c.label : '';
    return label === `checker-${pointIndex}`;
  }) as Checker[];

  remaining.forEach((checker, c) => {
    if (c >= newCount) {
      checker.destroy({ children: true });
      return;
    }
    const cx = pos.x + pos.width / 2;
    const cy = pos.isTop
      ? pos.y + checkerRadius + 4 + c * visualSpacing
      : pos.y + pos.height - checkerRadius - 4 - c * visualSpacing;
    gsap.to(checker.position, { x: cx, y: cy, duration, ease: 'power2.out' });
    checker.setSelected(
      selectedPoint === pointIndex && newCount > 0 && c === newCount - 1
    );
  });

  for (let i = layer.children.length - 1; i >= 0; i--) {
    const ch = layer.children[i];
    if (typeof ch.label === 'string' && ch.label === stackCountLabel(pointIndex)) {
      ch.destroy({ children: true });
    }
  }

  if (newCount >= 6 && fromPoint.player) {
    const cx = pos.x + pos.width / 2;
    const topCy = pos.isTop
      ? pos.y + checkerRadius + 4 + (newCount - 1) * visualSpacing
      : pos.y + pos.height - checkerRadius - 4 - (newCount - 1) * visualSpacing;
    const text = new Text({
      text: `${newCount}`,
      style: {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: Math.max(12, checkerRadius * 0.8),
        fontWeight: '700',
        fill: fromPoint.player === 'white' ? 0x2c2c2c : 0xf5ecd6,
      },
    });
    text.anchor.set(0.5);
    text.position.set(cx, topCy);
    text.label = stackCountLabel(pointIndex);
    layer.addChild(text);
  }
}

const DRAG_THRESHOLD_PX = 12;

function clientToLayerLocal(
  app: Application,
  layer: Container,
  clientX: number,
  clientY: number
): Point {
  const canvas = app.canvas;
  const rect = canvas.getBoundingClientRect();
  const sx = Math.max(rect.width, 1);
  const sy = Math.max(rect.height, 1);
  const x = ((clientX - rect.left) / sx) * app.renderer.width;
  const y = ((clientY - rect.top) / sy) * app.renderer.height;
  return layer.toLocal(new Point(x, y), app.stage);
}

function resolveDropTarget(
  layout: BoardLayout,
  localX: number,
  localY: number,
  player: PlayerColor
): number | null {
  for (let i = 0; i < 24; i++) {
    const p = layout.pointPositions[i];
    if (localX >= p.x && localX <= p.x + p.width && localY >= p.y && localY <= p.y + p.height) {
      return i;
    }
  }
  const bo = layout.bearOffPositions[player];
  const r = Math.max(72, layout.bounds.width * 0.06);
  if (Math.hypot(localX - bo.x, localY - bo.y) <= r) return BEAR_OFF_INDEX;
  return null;
}

/** When several legal moves hit the same destination, prefer using one die before spending both. */
function compareMovesSameDestination(a: Move, b: Move): number {
  if (Boolean(a.combined) !== Boolean(b.combined)) return a.combined ? 1 : -1;
  return a.dieValue - b.dieValue;
}

function pickMoveForDrop(from: number, to: number, state: GameState): Move | null {
  const candidates = getAvailableMoves(state).filter((m) => m.from === from && m.to === to);
  if (candidates.length === 0) return null;
  candidates.sort(compareMovesSameDestination);
  return candidates[0];
}

function scheduleFlyAndCommit(
  move: Move,
  flyingChecker: Checker,
  boardScene: Board,
  state: GameState,
  animatingRef: { current: boolean },
  onCommit: () => void
) {
  let toCx = 0;
  let toCy = 0;
  const checkerR = boardScene.layout.pointPositions[0].width * 0.42;

  if (move.to === BEAR_OFF_INDEX) {
    const bearOff = boardScene.layout.bearOffPositions[move.player];
    const offCount = move.player === 'white' ? state.whiteOff : state.blackOff;
    toCx = bearOff.x;
    toCy = bearOff.y - offCount * 6;
  } else {
    const toPos = boardScene.layout.pointPositions[move.to];
    const toPoint = state.board[move.to];
    const toCount = toPoint.count + (toPoint.player === move.player ? 0 : -toPoint.count);
    const newCount = toCount + 1;
    const toVisualSpacing =
      newCount > 5
        ? Math.min(checkerR * 1.85, (toPos.height - checkerR * 2 - 8) / (newCount - 1))
        : checkerR * 1.85;
    toCx = toPos.x + toPos.width / 2;
    toCy = toPos.isTop
      ? toPos.y + checkerR + 4 + (newCount - 1) * toVisualSpacing
      : toPos.y + toPos.height - checkerR - 4 - (newCount - 1) * toVisualSpacing;
  }

  const arcHeight = Math.min(160, Math.abs(toCy - flyingChecker.y) * 0.35 + 60);
  const midY = Math.min(flyingChecker.y, toCy) - arcHeight;
  const duration = 0.52;
  const landStart = duration;

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.killTweensOf(flyingChecker);
      gsap.killTweensOf(flyingChecker.scale);
      animatingRef.current = false;
      onCommit();
    },
  });

  tl.to(
    flyingChecker.scale,
    { x: 1.12, y: 1.12, duration: duration * 0.5, ease: 'power1.out' },
    0
  );
  tl.to(
    flyingChecker.scale,
    { x: 1, y: 1, duration: duration * 0.5, ease: 'power1.in' },
    duration * 0.5
  );
  tl.to(flyingChecker, { x: toCx, duration, ease: 'power2.inOut' }, 0);
  tl.to(
    flyingChecker,
    { rotation: (Math.random() > 0.5 ? 1 : -1) * 0.35, duration, ease: 'power2.inOut' },
    0
  );
  tl.to(flyingChecker, { y: midY, duration: duration / 2, ease: 'sine.out' }, 0);
  tl.to(flyingChecker, { y: toCy, duration: duration / 2, ease: 'sine.in' }, duration / 2);

  tl.to(flyingChecker, { rotation: 0, duration: 0.14, ease: 'power2.out' }, landStart);
  tl.to(
    flyingChecker.scale,
    { x: 1.06, y: 1.06, duration: 0.09, ease: 'power2.out' },
    landStart
  );
  tl.to(
    flyingChecker.scale,
    { x: 1, y: 1, duration: 0.2, ease: 'back.out(2.2)' },
    landStart + 0.07
  );
}

export function App() {
  const pixiContainerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const boardRef = useRef<Board | null>(null);
  const checkersLayerRef = useRef<Container | null>(null);
  const interactLayerRef = useRef<Container | null>(null);
  const highlightLayerRef = useRef<HighlightLayer | null>(null);
  const diceLayerRef = useRef<Container | null>(null);
  const dicePairRef = useRef<{ d1: DiceVisual; d2: DiceVisual } | null>(null);
  const lastDiceKeyRef = useRef<string>('');
  const animatingRef = useRef(false);
  /** Пока перетаскиваем — не вызывать drawCheckers (как при animating) */
  const draggingRef = useRef(false);
  type DragSession = {
    active: boolean;
    isDragging: boolean;
    from: number;
    checker: Checker;
    origX: number;
    origY: number;
    origZ: number;
    origScale: { x: number; y: number };
    startClientX: number;
    startClientY: number;
    offsetX: number;
    offsetY: number;
    pointerId: number;
  };
  const dragSessionRef = useRef<DragSession | null>(null);
  const endDragDocListenersRef = useRef<(() => void) | null>(null);

  const board = useGameStore((s) => s.board);
  const dice = useGameStore((s) => s.dice);
  const selectedPoint = useGameStore((s) => s.selectedPoint);
  const movesLeft = useGameStore((s) => s.movesLeft);
  const turn = useGameStore((s) => s.turn);
  const winner = useGameStore((s) => s.winner);
  const isRolling = useGameStore((s) => s.isRolling);
  const autoRoll = useGameStore((s) => s.autoRoll);

  useEffect(() => {
    if (!autoRoll || winner || movesLeft.length > 0 || isRolling) return;
    const id = window.setTimeout(() => {
      const st = useGameStore.getState();
      if (!st.autoRoll || st.winner || st.movesLeft.length > 0 || st.isRolling) return;
      st.rollDice();
    }, 0);
    return () => clearTimeout(id);
  }, [autoRoll, turn, movesLeft.length, winner, isRolling]);

  useEffect(() => {
    if (!pixiContainerRef.current) return;
    let destroyed = false;

    const init = async () => {
      const app = new Application();
      await app.init({
        background: '#143a31',
        resizeTo: window,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio, 2),
        autoDensity: true,
      });

      if (destroyed) {
        app.destroy(true, { children: true });
        return;
      }

      if (pixiContainerRef.current) {
        pixiContainerRef.current.appendChild(app.canvas);
      }
      appRef.current = app;

      const boardScene = new Board(app.screen.width, app.screen.height);
      app.stage.addChild(boardScene);
      boardRef.current = boardScene;

      const interactLayer = new Container();
      app.stage.addChild(interactLayer);
      interactLayerRef.current = interactLayer;
      drawInteractionZones();

      const checkersLayer = new Container();
      checkersLayer.sortableChildren = true;
      app.stage.addChild(checkersLayer);
      checkersLayerRef.current = checkersLayer;

      // Highlights ON TOP of checkers
      const highlightLayer = new HighlightLayer(boardScene.layout);
      app.stage.addChild(highlightLayer);
      highlightLayerRef.current = highlightLayer;

      const diceLayer = new Container();
      app.stage.addChild(diceLayer);
      diceLayerRef.current = diceLayer;

      const dieSize = Math.min(app.screen.width, app.screen.height) * 0.07;
      const d1 = new DiceVisual(dieSize);
      const d2 = new DiceVisual(dieSize);
      d1.alpha = 0;
      d2.alpha = 0;
      diceLayer.addChild(d1);
      diceLayer.addChild(d2);
      dicePairRef.current = { d1, d2 };

      drawCheckers();

      const onResize = () => {
        if (!appRef.current || !boardRef.current) return;
        boardRef.current.resize(app.screen.width, app.screen.height);
        if (highlightLayerRef.current) {
          highlightLayerRef.current.clearAll();
          (highlightLayerRef.current as any).layout = boardRef.current.layout;
        }
        const newSize = Math.min(app.screen.width, app.screen.height) * 0.07;
        if (dicePairRef.current) {
          dicePairRef.current.d1.destroy();
          dicePairRef.current.d2.destroy();
          const nd1 = new DiceVisual(newSize);
          const nd2 = new DiceVisual(newSize);
          nd1.alpha = 0;
          nd2.alpha = 0;
          diceLayer.addChild(nd1);
          diceLayer.addChild(nd2);
          dicePairRef.current = { d1: nd1, d2: nd2 };
        }
        drawInteractionZones();
        if (!animatingRef.current && !draggingRef.current) drawCheckers();
        const st = useGameStore.getState();
        if (st.dice.length === 2 && dicePairRef.current) {
          const [a1, a2] = getDiceVisualAlphas(st.dice as [number, number], st.movesLeft);
          dicePairRef.current.d1.alpha = a1;
          dicePairRef.current.d2.alpha = a2;
        }
      };
      window.addEventListener('resize', onResize);
      (app as any)._cleanup = () => window.removeEventListener('resize', onResize);
    };

    init();

    return () => {
      destroyed = true;
      endDragDocListenersRef.current?.();
      endDragDocListenersRef.current = null;
      if (appRef.current) {
        (appRef.current as any)._cleanup?.();
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    // Во время полёта шашки нельзя пересобирать слой — React-эффект от selectPoint(null)
    // иначе вызывает removeChildren() и убивает анимируемый displayObject (получается «телепорт»).
    if (animatingRef.current || draggingRef.current) return;
    drawCheckers();
  }, [board, selectedPoint]);

  // Update highlights when selection or available moves change
  useEffect(() => {
    const hl = highlightLayerRef.current;
    if (!hl) return;
    if (selectedPoint === null) {
      hl.clearAll();
      return;
    }
    const moves = getAvailableMoves(useGameStore.getState()).filter(
      (m) => m.from === selectedPoint
    );
    const destinations = moves.map((m) => m.to);
    hl.setSelectionRing(selectedPoint, true);
    hl.showDestinations(destinations);
  }, [selectedPoint, board, movesLeft]);

  useEffect(() => {
    if (dice.length === 0) {
      if (dicePairRef.current) {
        dicePairRef.current.d1.alpha = 0;
        dicePairRef.current.d2.alpha = 0;
      }
      lastDiceKeyRef.current = '';
      return;
    }
    const key = dice.join('-');
    if (key === lastDiceKeyRef.current) return;
    lastDiceKeyRef.current = key;
    animateDiceRoll(dice as [number, number]);
  }, [dice]);

  useEffect(() => {
    const pair = dicePairRef.current;
    if (!pair || dice.length !== 2) return;
    const [a1, a2] = getDiceVisualAlphas(dice as [number, number], movesLeft);
    pair.d1.alpha = a1;
    pair.d2.alpha = a2;
  }, [dice, movesLeft]);

  const drawInteractionZones = () => {
    const layer = interactLayerRef.current;
    const boardScene = boardRef.current;
    if (!layer || !boardScene) return;
    layer.removeChildren();

    boardScene.layout.pointPositions.forEach((pos, idx) => {
      const zone = new Graphics();
      zone.rect(pos.x, pos.y, pos.width, pos.height).fill({ color: 0xffffff, alpha: 0.001 });
      zone.eventMode = 'static';
      zone.cursor = 'pointer';
      zone.on('pointertap', () => handleZoneTap(idx));
      layer.addChild(zone);
    });
  };

  const handleZoneTap = (idx: number) => {
    if (animatingRef.current || draggingRef.current) return;
    const state = useGameStore.getState();

    // Zone clicks only handle movement to a destination, NOT selection
    if (state.selectedPoint !== null) {
      const validMoves = getAvailableMoves(state).filter((m) => m.from === state.selectedPoint && m.to === idx);
      if (validMoves.length > 0) {
        validMoves.sort(compareMovesSameDestination);
        performMove(validMoves[0]);
      } else {
        // If clicked on an empty zone that isn't a valid move, just deselect
        useGameStore.getState().selectPoint(null);
      }
    }
  };

  const performMove = (move: Move) => {
    const boardScene = boardRef.current;
    const layer = checkersLayerRef.current;
    if (!boardScene || !layer || animatingRef.current || draggingRef.current) return;

    const state = useGameStore.getState();
    const checkersAtSource = layer.children.filter((c) => {
      const label = typeof c.label === 'string' ? c.label : '';
      return label === `checker-${move.from}`;
    });
    const flyingChecker = checkersAtSource[checkersAtSource.length - 1] as Checker | undefined;

    highlightLayerRef.current?.clearAll();
    useGameStore.getState().selectPoint(null);

    if (!flyingChecker) {
      useGameStore.getState().attemptMove(move);
      return;
    }

    animatingRef.current = true;
    flyingChecker.zIndex = 1000;
    layer.sortChildren();
    layer.addChild(flyingChecker);
    relayoutSourceStackAfterLift(layer, boardScene, move.from, state.board, flyingChecker, null);

    scheduleFlyAndCommit(move, flyingChecker, boardScene, state, animatingRef, () =>
      useGameStore.getState().attemptMove(move)
    );
  };

  const applyCheckerTapSelection = (idx: number) => {
    if (animatingRef.current || draggingRef.current) return;
    const state = useGameStore.getState();
    if (state.isRolling || state.movesLeft.length === 0 || state.winner) return;

    if (state.selectedPoint !== null) {
      const validMoves = getAvailableMoves(state).filter(
        (m) => m.from === state.selectedPoint && m.to === idx
      );
      if (validMoves.length > 0) {
        validMoves.sort(compareMovesSameDestination);
        performMove(validMoves[0]);
        return;
      }
    }

    const point = state.board[idx];
    if (point.player === state.turn && point.count > 0) {
      if (state.selectedPoint === idx) {
        useGameStore.getState().selectPoint(null);
      } else {
        useGameStore.getState().selectPoint(idx);
      }
    }
  };

  const clearDragDocListeners = () => {
    endDragDocListenersRef.current?.();
    endDragDocListenersRef.current = null;
  };

  const springBackChecker = (s: DragSession) => {
    const layer = checkersLayerRef.current;
    gsap.killTweensOf(s.checker);
    gsap.killTweensOf(s.checker.position);
    gsap.killTweensOf(s.checker.scale);
    draggingRef.current = true;
    gsap.to(s.checker.position, {
      x: s.origX,
      y: s.origY,
      duration: 0.62,
      ease: 'elastic.out(1, 0.58)',
      onComplete: () => {
        s.checker.zIndex = s.origZ;
        s.checker.rotation = 0;
        layer?.sortChildren();
        draggingRef.current = false;
      },
    });
    gsap.to(s.checker.scale, {
      x: s.origScale.x,
      y: s.origScale.y,
      duration: 0.38,
      ease: 'power2.out',
    });
  };

  const onCheckerPointerDown = (
    pointIdx: number,
    checker: Checker,
    e: FederatedPointerEvent
  ) => {
    e.stopPropagation();
    if (animatingRef.current || draggingRef.current || dragSessionRef.current?.active) return;

    const state = useGameStore.getState();
    if (state.isRolling || state.movesLeft.length === 0 || state.winner) return;

    const point = state.board[pointIdx];
    if (point.player !== state.turn || point.count === 0) return;

    const layer = checkersLayerRef.current;
    const app = appRef.current;
    if (!layer || !app) return;

    const native = e.nativeEvent as PointerEvent | undefined;
    if (!native || native.pointerId === undefined) return;

    const sameStack = layer.children.filter((c) => {
      const label = typeof c.label === 'string' ? c.label : '';
      return label === `checker-${pointIdx}`;
    });
    if (sameStack.length === 0 || sameStack[sameStack.length - 1] !== checker) return;

    const local = e.getLocalPosition(layer);
    const sess: DragSession = {
      active: true,
      isDragging: false,
      from: pointIdx,
      checker,
      origX: checker.x,
      origY: checker.y,
      origZ: checker.zIndex ?? 0,
      origScale: { x: checker.scale.x, y: checker.scale.y },
      startClientX: native.clientX,
      startClientY: native.clientY,
      offsetX: checker.x - local.x,
      offsetY: checker.y - local.y,
      pointerId: native.pointerId,
    };
    dragSessionRef.current = sess;

    checker.cursor = 'grabbing';
    checker.zIndex = 1000;
    layer.sortChildren();

    const onMove = (ev: PointerEvent) => {
      const s = dragSessionRef.current;
      if (!s?.active || ev.pointerId !== s.pointerId) return;

      const dx = ev.clientX - s.startClientX;
      const dy = ev.clientY - s.startClientY;
      if (!s.isDragging && dx * dx + dy * dy > DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
        s.isDragging = true;
        draggingRef.current = true;
        highlightLayerRef.current?.clearAll();
        useGameStore.getState().selectPoint(null);
      }
      if (!s.isDragging) return;

      const lp = clientToLayerLocal(app, layer, ev.clientX, ev.clientY);
      s.checker.x = lp.x + s.offsetX;
      s.checker.y = lp.y + s.offsetY;
    };

    const onUp = (ev: PointerEvent) => {
      const s = dragSessionRef.current;
      if (!s?.active || ev.pointerId !== s.pointerId) return;

      clearDragDocListeners();
      try {
        app.canvas.releasePointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }

      s.checker.cursor = 'grab';

      if (!s.isDragging) {
        dragSessionRef.current = null;
        s.checker.zIndex = s.origZ;
        s.checker.scale.set(s.origScale.x, s.origScale.y);
        layer.sortChildren();
        applyCheckerTapSelection(pointIdx);
        return;
      }

      draggingRef.current = false;

      const boardScene = boardRef.current;
      if (!boardScene || !layer) {
        dragSessionRef.current = null;
        return;
      }

      const st = useGameStore.getState();
      const lp = clientToLayerLocal(app, layer, ev.clientX, ev.clientY);
      const drop = resolveDropTarget(boardScene.layout, lp.x, lp.y, st.turn);
      const move = drop !== null ? pickMoveForDrop(s.from, drop, st) : null;

      if (drop === null || !move) {
        dragSessionRef.current = null;
        springBackChecker(s);
        return;
      }

      dragSessionRef.current = null;

      animatingRef.current = true;
      highlightLayerRef.current?.clearAll();
      useGameStore.getState().selectPoint(null);

      s.checker.zIndex = 1000;
      layer.addChild(s.checker);
      relayoutSourceStackAfterLift(layer, boardScene, move.from, st.board, s.checker, null);

      scheduleFlyAndCommit(move, s.checker, boardScene, st, animatingRef, () =>
        useGameStore.getState().attemptMove(move)
      );
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    endDragDocListenersRef.current = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };

    try {
      app.canvas.setPointerCapture(native.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleCheckerTap = (idx: number, e: FederatedPointerEvent) => {
    e.stopPropagation();
    if (animatingRef.current || draggingRef.current) return;
    applyCheckerTapSelection(idx);
  };

  const drawCheckers = () => {
    const layer = checkersLayerRef.current;
    const boardScene = boardRef.current;
    const currentBoard = useGameStore.getState().board;
    const currentSelected = useGameStore.getState().selectedPoint;
    if (!layer || !boardScene) return;
    if (animatingRef.current || draggingRef.current) return;

    layer.removeChildren();

    const layout = boardScene.layout;
    const pointWidth = layout.pointPositions[0].width;
    const checkerRadius = pointWidth * 0.42;

    for (let i = 0; i < 24; i++) {
      const point = currentBoard[i];
      const pos = layout.pointPositions[i];
      if (!point.player || point.count === 0) continue;

      const maxLooseStack = 5;
      const visualSpacing = point.count > maxLooseStack
        ? Math.min(checkerRadius * 1.85, (pos.height - checkerRadius * 2 - 8) / (point.count - 1))
        : checkerRadius * 1.85;

      for (let c = 0; c < point.count; c++) {
        const checker = new Checker(point.player, checkerRadius);
        const cx = pos.x + pos.width / 2;
        const cy = pos.isTop
          ? pos.y + checkerRadius + 4 + c * visualSpacing
          : pos.y + pos.height - checkerRadius - 4 - c * visualSpacing;
        checker.position.set(cx, cy);

        checker.eventMode = 'static';
        checker.label = `checker-${i}`;
        const isTop = c === point.count - 1;
        if (isTop) {
          checker.cursor = 'grab';
          checker.on('pointerdown', (e) => onCheckerPointerDown(i, checker, e));
        } else {
          checker.cursor = 'pointer';
          checker.on('pointertap', (e) => handleCheckerTap(i, e));
        }
        
        // Top checker on selected point gets highlighted
        if (i === currentSelected && c === point.count - 1) {
          checker.setSelected(true);
        }
        layer.addChild(checker);
      }

      if (point.count >= 6) {
        const cx = pos.x + pos.width / 2;
        const topCy = pos.isTop
          ? pos.y + checkerRadius + 4 + (point.count - 1) * visualSpacing
          : pos.y + pos.height - checkerRadius - 4 - (point.count - 1) * visualSpacing;

        const text = new Text({
          text: `${point.count}`,
          style: {
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: Math.max(12, checkerRadius * 0.8),
            fontWeight: '700',
            fill: point.player === 'white' ? 0x2c2c2c : 0xf5ecd6,
          },
        });
        text.anchor.set(0.5);
        text.position.set(cx, topCy);
        text.label = stackCountLabel(i);
        layer.addChild(text);
      }
    }
  };

  const animateDiceRoll = async (rolled: [number, number]) => {
    const app = appRef.current;
    const boardScene = boardRef.current;
    const pair = dicePairRef.current;
    if (!app || !boardScene || !pair) return;

    const turnNow = useGameStore.getState().turn;
    const layout = boardScene.layout;

    const halfX = turnNow === 'white'
      ? layout.bounds.x + layout.bounds.width * 0.7
      : layout.bounds.x + layout.bounds.width * 0.3;
    const landingY = layout.bounds.y + layout.bounds.height * 0.5;
    const spread = 70;

    const startD1X = turnNow === 'white' ? layout.bounds.x + layout.bounds.width + 100 : layout.bounds.x - 100;
    const startD1Y = layout.bounds.y + layout.bounds.height * 0.3;
    const startD2X = startD1X + (turnNow === 'white' ? 60 : -60);
    const startD2Y = startD1Y + 30;

    pair.d1.alpha = 1;
    pair.d2.alpha = 1;

    await Promise.all([
      pair.d1.roll(startD1X, startD1Y, halfX - spread / 2, landingY - 10, rolled[0]),
      pair.d2.roll(startD2X, startD2Y, halfX + spread / 2, landingY + 10, rolled[1]),
    ]);

    useGameStore.getState().finishRoll();
  };

  void turn;
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-[#143a31]">
      <div ref={pixiContainerRef} className="absolute inset-0" />
      <HUD />
    </div>
  );
}

export default App;
