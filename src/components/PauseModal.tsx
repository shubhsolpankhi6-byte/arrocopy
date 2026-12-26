import { Grid3X3, Home, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { THEME_PALETTES, ThemeId } from '../game/types';

interface PauseModalProps {
  levelId: number;
  theme: ThemeId;
  soundEnabled: boolean;
  onResume: () => void;
  onRestart: () => void;
  onLevels: () => void;
  onMenu: () => void;
  onToggleSound: () => void;
}

export function PauseModal({
  levelId,
  theme,
  soundEnabled,
  onResume,
  onRestart,
  onLevels,
  onMenu,
  onToggleSound,
}: PauseModalProps) {
  const palette = THEME_PALETTES[theme];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15, 23, 42, 0.52)', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div
        className="animate-modal-pop w-full max-w-xs rounded-3xl p-6 text-center"
        style={{
          background: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          boxShadow: '0 24px 50px -12px rgba(15, 23, 42, 0.45)',
        }}
      >
        <h2
          id="pause-title"
          className="font-display text-3xl font-bold"
          style={{ color: palette.textPrimary }}
        >
          Paused
        </h2>
        <p className="mt-1 text-sm font-semibold" style={{ color: palette.textSecondary }}>
          Level {levelId}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="btn-3d font-display flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl text-xl font-bold text-white"
            style={{
              background: 'linear-gradient(180deg, #34D399 0%, #10B981 100%)',
              boxShadow: '0 5px 0 0 #047857',
            }}
          >
            <Play className="h-5 w-5 fill-white" aria-hidden="true" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="btn-3d font-display flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-base font-semibold text-white"
            style={{
              background: 'linear-gradient(180deg, #60A5FA 0%, #3B82F6 100%)',
              boxShadow: '0 4px 0 0 #1D4ED8',
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Restart</span>
          </button>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLevels}
              aria-label="Levels"
              className="btn-3d flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-bold"
              style={{
                background: palette.isDark ? '#334155' : '#F1F5F9',
                color: palette.textPrimary,
              }}
            >
              <Grid3X3 className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="btn-3d flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-bold"
              style={{
                background: palette.isDark ? '#334155' : '#F1F5F9',
                color: palette.textPrimary,
              }}
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5 opacity-60" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onMenu}
              aria-label="Main menu"
              className="btn-3d flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-bold"
              style={{
                background: palette.isDark ? '#334155' : '#F1F5F9',
                color: palette.textPrimary,
              }}
            >
              <Home className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
