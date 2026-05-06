import { useGameStore } from '../store/useGameStore';
import { motion } from 'framer-motion';
import { CHECKERS_PER_PLAYER } from '../game/constants';
import { APP_PUBLISHER, APP_VERSION_DISPLAY } from '../appMeta';
import { useState, type ReactNode } from 'react';
import type { PlayerColor } from '../game/types';

type Winner = PlayerColor | null;
type Overlay = 'menu' | 'settings' | null;

export function HUD() {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const {
    turn,
    movesLeft,
    winner,
    isRolling,
    whiteOff,
    blackOff,
    rollDice,
    initGame,
  } = useGameStore();
  const canRoll = !winner && movesLeft.length === 0 && !isRolling;
  const startNewGame = () => {
    initGame();
    setOverlay(null);
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none">
      <TopBar
        turn={turn}
        winner={winner}
        whiteOff={whiteOff}
        blackOff={blackOff}
        onOpenMenu={() => setOverlay('menu')}
        onOpenSettings={() => setOverlay('settings')}
      />
      <CenterActions canRoll={canRoll} onRoll={rollDice} winner={winner} onRestart={initGame} isRolling={isRolling} />
      {overlay === 'menu' && (
        <MainMenuOverlay
          onResume={() => setOverlay(null)}
          onNewGame={startNewGame}
          onOpenSettings={() => setOverlay('settings')}
        />
      )}
      {overlay === 'settings' && (
        <SettingsPanel
          onClose={() => setOverlay(null)}
          onNewGame={startNewGame}
        />
      )}
      <HudCreditsStrip />
    </div>
  );
}

function TopBar({
  turn,
  winner,
  whiteOff,
  blackOff,
  onOpenMenu,
  onOpenSettings,
}: {
  turn: PlayerColor;
  winner: Winner;
  whiteOff: number;
  blackOff: number;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <div className="absolute top-0 left-0 right-0 flex items-center justify-between p-4">
      <button
        onClick={onOpenMenu}
        aria-label="Open main menu"
        className="pointer-events-auto z-10 w-11 h-11 rounded-full bg-black/30 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/90 hover:bg-black/50 transition shadow-lg active:scale-95"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2">
        <PlayerBadge turn={turn} winner={winner} />
      </div>

      <div className="z-10 ml-auto flex items-center gap-2">
        <CollapsibleBearOff whiteOff={whiteOff} blackOff={blackOff} />
        <button
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="pointer-events-auto w-11 h-11 rounded-full bg-black/30 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/90 hover:bg-black/50 transition shadow-lg active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function MainMenuOverlay({
  onResume,
  onNewGame,
  onOpenSettings,
}: {
  onResume: () => void;
  onNewGame: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <ModalShell onClose={onResume}>
      <motion.div
        initial={{ y: 24, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        className="w-[min(360px,calc(100vw-32px))] rounded-[28px] border border-amber-100/20 bg-black/55 p-6 text-center text-white shadow-soft backdrop-blur-xl"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-100/25 bg-amber-300/10 text-amber-100">
          <DiceIcon />
        </div>
        <h2 className="font-display text-3xl font-bold tracking-wide text-amber-50">
          Long Backgammon
        </h2>
        <p className="mt-2 text-sm font-medium text-white/55">
          Game paused
        </p>

        <div className="mt-6 space-y-3">
          <MenuButton variant="primary" onClick={onResume}>
            Continue
          </MenuButton>
          <MenuButton onClick={onNewGame}>
            New game
          </MenuButton>
          <MenuButton onClick={onOpenSettings}>
            Settings
          </MenuButton>
        </div>
        <CreditsBlock className="mt-8 border-t border-white/10 pt-5" />
      </motion.div>
    </ModalShell>
  );
}

function SettingsPanel({
  onClose,
  onNewGame,
}: {
  onClose: () => void;
  onNewGame: () => void;
}) {
  return (
    <ModalShell onClose={onClose}>
      <motion.div
        initial={{ x: 28, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="absolute right-4 top-20 w-[min(360px,calc(100vw-32px))] rounded-[28px] border border-white/10 bg-black/55 p-5 text-white shadow-soft backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-100/60">
              Settings
            </div>
            <h2 className="mt-1 text-xl font-black tracking-wide text-white">
              Game menu
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <SettingsBlock title="Game">
            <MenuButton onClick={onNewGame}>
              Restart game
            </MenuButton>
          </SettingsBlock>

          <SettingsBlock title="Dice">
            <AutoRollToggle />
          </SettingsBlock>

          <SettingsBlock title="Controls">
            <p className="text-sm leading-6 text-white/65">
              Tap a checker to select it, tap a highlighted point to move, or drag the top checker directly onto a valid destination.
            </p>
          </SettingsBlock>

          <SettingsBlock title="Coming soon">
            <div className="space-y-2">
              <DisabledSetting label="Sound effects" />
              <DisabledSetting label="Haptics" />
            </div>
          </SettingsBlock>

          <CreditsBlock className="border-t border-white/10 pt-4" compact />
        </div>
      </motion.div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-emerald-950/45 p-4 backdrop-blur-sm">
      <button
        aria-label="Close overlay"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}

function MenuButton({
  children,
  onClick,
  variant = 'ghost',
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'ghost';
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`w-full rounded-2xl border px-5 py-3 text-sm font-black uppercase tracking-[0.16em] transition ${
        variant === 'primary'
          ? 'border-amber-100/40 bg-amber-300/90 text-amber-950 shadow-lg hover:bg-amber-200'
          : 'border-white/10 bg-white/5 text-white/85 hover:bg-white/10'
      }`}
    >
      {children}
    </motion.button>
  );
}

function AutoRollToggle() {
  const autoRoll = useGameStore((s) => s.autoRoll);
  const setAutoRoll = useGameStore((s) => s.setAutoRoll);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={autoRoll}
      onClick={() => setAutoRoll(!autoRoll)}
      className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:bg-white/[0.07]"
    >
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-white/90">Auto roll</div>
        <div className="mt-0.5 text-xs leading-snug text-white/50">
          Roll the dice automatically when your turn starts.
        </div>
      </div>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
          autoRoll ? 'bg-amber-400/90' : 'bg-white/15'
        }`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
            autoRoll ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

function SettingsBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-100/55">
        {title}
      </div>
      {children}
    </section>
  );
}

function DisabledSetting({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-sm font-semibold text-white/55">{label}</span>
      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
        Soon
      </span>
    </div>
  );
}

function CreditsBlock({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={`text-center ${className}`}>
      <p className={`font-medium text-white/45 ${compact ? 'text-[11px] leading-relaxed' : 'text-xs leading-relaxed'}`}>
        Creator: {APP_PUBLISHER}
      </p>
      <p className={`mt-1 font-bold text-amber-100/55 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
        Version {APP_VERSION_DISPLAY}
      </p>
    </div>
  );
}

/** Thin always-visible credits when no modal covers the board. */
function HudCreditsStrip() {
  return (
    <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-[5] flex justify-center px-4">
      <p className="max-w-md text-center text-[10px] font-medium leading-snug text-white/40">
        {APP_PUBLISHER} · {APP_VERSION_DISPLAY}
      </p>
    </div>
  );
}

function PlayerBadge({ turn, winner }: { turn: PlayerColor; winner: Winner }) {
  const active = winner ?? turn;
  return (
    <motion.div
      key={active}
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-5 py-2 flex items-center gap-3 shadow-xl"
    >
      <div
        className={`w-7 h-7 rounded-full border-2 ${
          active === 'white'
            ? 'bg-gradient-to-br from-white to-amber-100 border-amber-200/50'
            : 'bg-gradient-to-br from-zinc-700 to-black border-zinc-500/40'
        } shadow-inner`}
      />
      <span className="text-white text-sm font-semibold tracking-wide uppercase">
        {winner ? `${active} wins!` : `${active}'s turn`}
      </span>
    </motion.div>
  );
}

function CollapsibleBearOff({
  whiteOff,
  blackOff,
}: {
  whiteOff: number;
  blackOff: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const totalOff = whiteOff + blackOff;

  return (
    <div className="relative pointer-events-auto">
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((open) => !open)}
        className="ml-auto flex h-11 items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 text-white shadow-lg backdrop-blur-md transition hover:bg-black/45 sm:gap-3 sm:px-4"
        aria-expanded={isOpen}
      >
        <span className="hidden text-[10px] font-bold uppercase tracking-[0.22em] text-amber-100/65 sm:inline">
          Bear off
        </span>
        <span className="rounded-full bg-amber-300/15 px-2 py-0.5 text-xs font-bold text-amber-100 ring-1 ring-amber-200/15">
          {totalOff}/{CHECKERS_PER_PLAYER * 2}
        </span>
        <span className={`text-amber-100/70 transition ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDownIcon />
        </span>
      </motion.button>

      {isOpen && (
        <motion.div
          initial={{ y: -8, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -8, opacity: 0, scale: 0.98 }}
          className="absolute right-0 mt-2 w-[260px]"
        >
          <BearOffProgressCard whiteOff={whiteOff} blackOff={blackOff} />
        </motion.div>
      )}
    </div>
  );
}

function InfoCard({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ y: -8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className={`rounded-2xl border border-white/10 bg-black/35 px-3.5 py-3 text-white shadow-soft backdrop-blur-md sm:px-4 ${className}`}
    >
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-100/60">
        {label}
      </div>
      {children}
    </motion.section>
  );
}

function BearOffProgressCard({
  whiteOff,
  blackOff,
}: {
  whiteOff: number;
  blackOff: number;
}) {
  return (
    <InfoCard label="Bear off" className="w-full md:w-[260px]">
      <div className="space-y-2.5">
        <ProgressRow player="white" value={whiteOff} />
        <ProgressRow player="black" value={blackOff} />
      </div>
    </InfoCard>
  );
}

function ProgressRow({ player, value }: { player: PlayerColor; value: number }) {
  const percent = Math.round((value / CHECKERS_PER_PLAYER) * 100);

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-xs font-semibold">
        <span className="flex items-center gap-2 capitalize text-white/80">
          <PlayerDot player={player} size="sm" />
          {player}
        </span>
        <span className="font-bold text-amber-100">
          {value}/{CHECKERS_PER_PLAYER}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${
            player === 'white'
              ? 'bg-gradient-to-r from-white to-amber-200'
              : 'bg-gradient-to-r from-zinc-600 to-zinc-950'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function PlayerDot({ player, size = 'md' }: { player: PlayerColor; size?: 'sm' | 'md' }) {
  const sizeClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-7 w-7';

  return (
    <span
      className={`${sizeClass} shrink-0 rounded-full border-2 ${
        player === 'white'
          ? 'border-amber-200/60 bg-gradient-to-br from-white to-amber-100'
          : 'border-zinc-500/50 bg-gradient-to-br from-zinc-700 to-black'
      } shadow-inner`}
    />
  );
}

function CenterActions({
  canRoll,
  onRoll,
  winner,
  onRestart,
  isRolling,
}: {
  canRoll: boolean;
  onRoll: () => void;
  winner: Winner;
  onRestart: () => void;
  isRolling: boolean;
}) {
  if (!winner && !canRoll && !isRolling) return null;

  const label = winner ? 'Play again' : isRolling ? 'Rolling...' : 'Roll dice';
  const onClick = winner ? onRestart : onRoll;
  const disabled = !winner && !canRoll;

  return (
    <div className="absolute left-1/2 top-1/2 pointer-events-auto -translate-x-1/2 -translate-y-1/2">
      <motion.button
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={!disabled ? { scale: 1.04 } : {}}
        whileTap={!disabled ? { scale: 0.96 } : {}}
        disabled={disabled}
        onClick={onClick}
        className="group relative overflow-hidden rounded-2xl border border-amber-200/35 bg-black/45 px-8 py-4 text-base font-black uppercase tracking-[0.16em] text-amber-50 shadow-soft backdrop-blur-md transition hover:border-amber-100/70 hover:bg-black/55 disabled:cursor-wait disabled:text-white/55 sm:px-10 sm:text-lg"
      >
        <span className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-amber-100/70 to-transparent" />
        <span className="relative flex items-center justify-center gap-2.5">
          <DiceIcon />
          {label}
        </span>
      </motion.button>
    </div>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function DiceIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" />
      <circle cx="16" cy="8" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="8" cy="16" r="1.2" fill="currentColor" />
      <circle cx="16" cy="16" r="1.2" fill="currentColor" />
    </svg>
  );
}
