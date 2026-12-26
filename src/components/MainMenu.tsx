import { Grid3X3, Play, Settings, Star, Trophy, Volume2, VolumeX } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/levels';
import { getTotalStars } from '../game/storage';
import { DIRECTION_STYLES, Direction, PlayerProgress, THEME_PALETTES } from '../game/types';

interface MainMenuProps {
  progress: PlayerProgress;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
}

function EmblemTile({ dir, delay }: { dir: Direction; delay: string }) {
  const cfg = DIRECTION_STYLES[dir];
  return (
    <div
      className="animate-tile-enter flex h-16 w-16 items-center justify-center rounded-2xl sm:h-20 sm:w-20 sm:rounded-[22px]"
      style={{
        background: `linear-gradient(180deg, ${cfg.faceLight} 0%, ${cfg.face} 100%)`,
        boxShadow: `0 6px 0 0 ${cfg.bevel}, 0 12px 24px -8px rgba(15, 23, 42, 0.35)`,
        animationDelay: delay,
      }}
    >
      <svg
        width="38"
        height="38"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ transform: `rotate(${cfg.rotationDeg}deg)` }}
        aria-hidden="true"
      >
        <path
          d="M20 7.5L31.5 19.5C32.7 20.75 31.82 22.8 30.08 22.8H24.6V30.2C24.6 31.64 23.44 32.8 22 32.8H18C16.56 32.8 15.4 31.64 15.4 30.2V22.8H9.92C8.18 22.8 7.3 20.75 8.5 19.5L20 7.5Z"
          fill="#FFFFFF"
          stroke="rgba(0,0,0,0.12)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function MainMenu({
  progress,
  onPlay,
  onOpenLevels,
  onOpenSettings,
  onToggleSound,
}: MainMenuProps) {
  const palette = THEME_PALETTES[progress.settings.theme];
  const totalStars = getTotalStars(progress);
  const maxStars = TOTAL_LEVELS * 3;
  const completedCount = Object.values(progress.records).filter((r) => r.completed).length;

  return (
    <main className="relative flex min-h-dvh w-full flex-col items-center justify-between px-5 py-6 sm:px-8 sm:py-8">
      {/* Top utility row: Sound button anchored top-right, clean progress summary top-left */}
      <div className="flex w-full max-w-2xl items-center justify-between">
        <div
          className="flex items-center gap-3 text-sm font-bold tabular-nums"
          style={{ color: palette.textPrimary }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            {totalStars}/{maxStars}
          </span>
          <span className="opacity-35" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
            {progress.totalBestScore.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={progress.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="btn-3d flex h-12 w-12 items-center justify-center rounded-2xl transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
          style={{
            background: palette.cardBg,
            color: palette.textPrimary,
            boxShadow: palette.isDark
              ? '0 4px 0 0 rgba(15,23,42,0.85), 0 8px 18px -6px rgba(0,0,0,0.45)'
              : '0 4px 0 0 rgba(148,163,184,0.42), 0 8px 18px -6px rgba(15,65,125,0.2)',
          }}
        >
          {progress.settings.soundEnabled ? (
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-5 w-5 opacity-60" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Center hero emblem + title + primary actions */}
      <div className="flex w-full max-w-sm flex-col items-center text-center sm:max-w-md">
        <div className="animate-float-slow mb-7 grid grid-cols-2 gap-3 sm:gap-4" aria-hidden="true">
          <EmblemTile dir="UP" delay="0ms" />
          <EmblemTile dir="RIGHT" delay="70ms" />
          <EmblemTile dir="LEFT" delay="140ms" />
          <EmblemTile dir="DOWN" delay="210ms" />
        </div>

        <h1
          className="font-display text-balance text-5xl font-bold tracking-tight sm:text-6xl"
          style={{
            color: palette.textPrimary,
            textShadow: palette.isDark ? '0 4px 16px rgba(0,0,0,0.45)' : '0 2px 0 rgba(255,255,255,0.75)',
          }}
        >
          Arrow Escape
        </h1>

        <p
          className="mt-2.5 max-w-xs text-base font-medium sm:text-lg"
          style={{ color: palette.textSecondary }}
        >
          Tap clear arrows to slide them off the grid.
        </p>

        {/* Primary Play CTA */}
        <div className="mt-9 flex w-full flex-col gap-3.5">
          <button
            type="button"
            onClick={onPlay}
            className="btn-3d font-display flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-2xl font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
            style={{
              background: 'linear-gradient(180deg, #34D399 0%, #10B981 100%)',
              boxShadow: '0 6px 0 0 #047857, 0 16px 30px -10px rgba(5, 150, 105, 0.55)',
            }}
          >
            <Play className="h-7 w-7 fill-white" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {completedCount === 0 ? 'Play' : `Play Level ${progress.currentLevel}`}
            </span>
          </button>

          {/* Secondary button pair: Levels & Settings */}
          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={onOpenLevels}
              className="btn-3d font-display flex h-14 items-center justify-center gap-2 rounded-2xl text-lg font-semibold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
              style={{
                background: 'linear-gradient(180deg, #60A5FA 0%, #3B82F6 100%)',
                boxShadow: '0 5px 0 0 #1D4ED8, 0 12px 24px -10px rgba(29, 78, 216, 0.48)',
              }}
            >
              <Grid3X3 className="h-5 w-5" aria-hidden="true" />
              <span className="whitespace-nowrap">Levels</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="btn-3d font-display flex h-14 items-center justify-center gap-2 rounded-2xl text-lg font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
              style={{
                background: palette.cardBg,
                color: palette.textPrimary,
                boxShadow: palette.isDark
                  ? '0 5px 0 0 rgba(15,23,42,0.85), 0 12px 24px -10px rgba(0,0,0,0.5)'
                  : '0 5px 0 0 rgba(148,163,184,0.45), 0 12px 24px -10px rgba(15,65,125,0.2)',
              }}
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
              <span className="whitespace-nowrap">Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quiet bottom progress line */}
      <div
        className="flex items-center gap-2 text-xs font-semibold sm:text-sm"
        style={{ color: palette.textSecondary }}
      >
        <span>
          {completedCount} of {TOTAL_LEVELS} cleared
        </span>
        <span className="opacity-40" aria-hidden="true">
          ·
        </span>
        <span>Progress saved on device</span>
      </div>
    </main>
  );
}
