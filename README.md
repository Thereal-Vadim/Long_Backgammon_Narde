# Long Backgammon Narde

**Version:** 1.0 (Stable) · **Publisher:** Kefir Software Company

Mobile-first Android game built with **React + Vite + TypeScript**, rendering the
board with **PixiJS v8** for buttery-smooth 60 FPS, and packaged for Android via
**Capacitor**.

## Tech stack

- **React 19** + **Vite** + **TypeScript** — UI shell, build tooling
- **PixiJS v8** — WebGL rendering of the board, checkers, dice and particles
- **@pixi/particle-emitter** — sparks/dust on dice & checker impact
- **GSAP** — smooth tweens for checker movement
- **Tailwind CSS v3** — HUD layout
- **Framer Motion** — modal transitions
- **Zustand** — game state store
- **Capacitor 8** + **@capacitor/haptics**, **@capacitor/screen-orientation**,
  **@capacitor/splash-screen**, **@capacitor/status-bar**
- **@capacitor/assets** — one-shot icon/splash generation

## Project layout

```
src/
├── game/         # Pure TypeScript game core (rules, state machine)
│   ├── types.ts
│   ├── constants.ts
│   ├── rules.ts          # getAvailableMoves(), validation
│   ├── dice.ts           # roll + remaining moves
│   └── engine.ts         # makeMove, endTurn, init
├── store/         # Zustand store wrapping the engine
├── hooks/         # useBackgammon(), useHaptics(), useResize()
├── pixi/          # PixiJS scene: Board, Checker, Dice, Particles
├── components/    # React UI: HUD, MainMenu, GameOverModal
└── utils/         # geometry, helpers
```

## Long backgammon rules implemented

- Checkers move strictly counter-clockwise: white **23 → 0**, black **11 → 12 → 0 → 11**
  (encoded as a per-player path of 24 indices).
- "Head" rule — only one checker may be removed from the starting point per turn
  (with a doubles exception on the very first turn: two from head allowed for
  rolls 6/4/3 from the opening position).
- A point with **any opposing checker** cannot be entered (single-color rule).
- "Six-prime" rule: you may not build a closed block of six consecutive points
  if no opponent checker lies ahead of that block.
- Bearing off (`Bear-off`) when all 15 checkers are in the home quadrant.

## Scripts

```bash
npm run dev          # web dev server
npm run build        # production web build
npm run preview      # preview built app
npm run cap:sync     # sync web build to Android
npm run cap:open     # open Android Studio
npm run assets       # regenerate Android icons + splash
```

## Android build

```bash
npm install
npm run build
npx cap add android        # one-time
npm run cap:sync
npm run cap:open
```

Build & sign the APK from Android Studio.
