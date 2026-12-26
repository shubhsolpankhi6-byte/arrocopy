import { CSSProperties, useMemo } from 'react';
import { ArrowRight, Grid3X3, RotateCcw, Star } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/levels';
import { THEME_PALETTES, ThemeId } from '../game/types';

interface LevelCompleteModalProps {
  levelId: number;
  levelTitle: string;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  stars: number;
  mistakes: number;
  maxCombo: number;
  theme: ThemeId;
  onNextLevel: () => void;
  onReplay: () => void;
  onLevels: () => void;
}

const CONFETTI_COLORS = ['#10B981', '#3B82F6', '#F43F5E', '#F59E0B', '#A855F7', '#FDE047'];

export function LevelCompleteModal({
  levelId,
  levelTitle,
  score,
  bestScore,
  isNewBest,
  stars,
  mistakes,
  maxCombo,
  theme,
  onNextLevel,
  onReplay,
  onLevels,
}: LevelCompleteModalProps) {
  const palette = THEME_PALETTES[theme];
  const isFinalLevel = levelId >= TOTAL_LEVELS;

  const confettiPieces = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const cx = (i - 14) * 16 + ((i * 7) % 19) - 9;
      const drift = ((i % 2 === 0 ? 1 : -1) * (18 + (i * 11) % 36));
      const delay = (i % 7) * 65;
      const dur = 1500 + (i % 5) * 180;
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      return { id: i, cx, drift, delay, dur, color, round: i % 3 === 0 };
    });
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4"
      style={{ background: 'rgba(15, 23, 42, 0.54)', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-title"
    >
      {/* Celebratory confetti burst */}
      <div className="pointer-events-none fixed inset-0 flex justify-center overflow-hidden" aria-hidden="true">
        {confettiPieces.map((p) => {
          const style: CSSProperties = {
            position: 'absolute',
            top: '18%',
            width: p.round ? '9px' : '8px',
            height: p.round ? '9px' : '14px',
            borderRadius: p.round ? '9999px' : '3px',
            background: p.color,
            ['--cx' as string]: `${p.cx}px`,
            ['--drift' as string]: `${p.drift}px`,
            ['--delay' as string]: `${p.delay}ms`,
            ['--dur' as string]: `${p.dur}ms`,
          };
          return <span key={p.id} style={style} className="animate-confetti-fall" />;
        })}
      </div>

      <div
        className="animate-modal-pop relative z-10 w-full max-w-sm rounded-3xl p-6 text-center sm:p-7"
        style={{
          background: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          boxShadow: '0 26px 56px -12px rgba(15, 23, 42, 0.5)',
        }}
      >
        <p className="text-xs font-bold tracking-wide" style={{ color: palette.accent }}>
          Level {levelId} · {levelTitle}
        </p>
        <h2
          id="complete-title"
          className="font-display mt-1 text-3xl font-bold sm:text-4xl"
          style={{ color: palette.textPrimary }}
        >
          {isFinalLevel ? 'All Cleared!' : 'Level Clear!'}
        </h2>

        {/* Animated 3-star reveal */}
        <div className="my-5 flex items-center justify-center gap-3" aria-label={`${stars} out of 3 stars`}>
          {[1, 2, 3].map((s) => {
            const earned = s <= stars;
            const isCenter = s === 2;
            return (
              <div
                key={s}
                className="animate-star-pop"
                style={{
                  animationDelay: `${120 + s * 110}ms`,
                  marginTop: isCenter ? '-12px' : '4px',
                }}
              >
                <Star
                  className={`${isCenter ? 'h-14 w-14' : 'h-11 w-11'} drop-shadow-md ${
                    earned
                      ? 'fill-amber-400 text-amber-500'
                      : palette.isDark
                        ? 'fill-slate-700 text-slate-600'
                        : 'fill-slate-200 text-slate-300'
                  }`}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>

        {/* Clean score summary */}
        <div
          className="rounded-2xl px-4 py-3.5"
          style={{
            background: palette.isDark ? 'rgba(15,23,42,0.5)' : '#F1F5F9',
          }}
        >
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold" style={{ color: palette.textSecondary }}>
              Score
            </span>
            <span
              className="font-display text-3xl font-bold tabular-nums"
              style={{ color: palette.textPrimary }}
            >
              {score.toLocaleString()}
            </span>
          </div>
          <div
            className="mt-2.5 flex items-center justify-between border-t pt-2.5 text-xs font-semibold tabular-nums"
            style={{
              color: palette.textSecondary,
              borderColor: palette.isDark ? 'rgba(71,85,105,0.45)' : 'rgba(148,163,184,0.3)',
            }}
          >
            <span>
              Best {bestScore.toLocaleString()}
              {isNewBest ? ' · New' : ''}
            </span>
            <span>
              {mistakes === 0 ? 'Flawless' : `${mistakes} blocked`} · ×{Math.max(1, maxCombo)}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex flex-col gap-3">
          {!isFinalLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="btn-3d font-display flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-xl font-bold text-white"
              style={{
                background: 'linear-gradient(180deg, #34D399 0%, #10B981 100%)',
                boxShadow: '0 5px 0 0 #047857',
              }}
            >
              <span>Next Level</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onLevels}
              className="btn-3d font-display flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-xl font-bold text-white"
              style={{
                background: 'linear-gradient(180deg, #34D399 0%, #10B981 100%)',
                boxShadow: '0 5px 0 0 #047857',
              }}
            >
              <Grid3X3 className="h-5 w-5" aria-hidden="true" />
              <span>All Levels</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="btn-3d font-display flex h-12 items-center justify-center gap-2 rounded-2xl text-base font-semibold text-white"
              style={{
                background: 'linear-gradient(180deg, #60A5FA 0%, #3B82F6 100%)',
                boxShadow: '0 4px 0 0 #1D4ED8',
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onLevels}
              className="btn-3d font-display flex h-12 items-center justify-center gap-2 rounded-2xl text-base font-semibold"
              style={{
                background: palette.isDark ? '#334155' : '#E2E8F0',
                color: palette.textPrimary,
                boxShadow: palette.isDark ? '0 4px 0 0 #0F172A' : '0 4px 0 0 #CBD5E1',
              }}
            >
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
              <span>Levels</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
