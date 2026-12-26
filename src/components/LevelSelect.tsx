import { ChevronLeft, Lock, Star } from 'lucide-react';
import { LEVELS, TOTAL_LEVELS } from '../game/levels';
import { getTotalStars } from '../game/storage';
import { DifficultyTier, PlayerProgress, THEME_PALETTES } from '../game/types';

interface LevelSelectProps {
  progress: PlayerProgress;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

const TIER_ORDER: DifficultyTier[] = ['Warmup', 'Breeze', 'Twist', 'Master', 'Grandmaster'];

const TIER_ACCENT: Record<DifficultyTier, string> = {
  Warmup: '#10B981',
  Breeze: '#3B82F6',
  Twist: '#F59E0B',
  Master: '#F43F5E',
  Grandmaster: '#8B5CF6',
};

export function LevelSelect({ progress, onSelectLevel, onBack }: LevelSelectProps) {
  const palette = THEME_PALETTES[progress.settings.theme];
  const totalStars = getTotalStars(progress);
  const maxStars = TOTAL_LEVELS * 3;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-5 sm:px-6 sm:py-7">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to menu"
          className="btn-3d flex h-12 items-center gap-1.5 rounded-2xl px-4 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
          style={{
            background: palette.cardBg,
            color: palette.textPrimary,
            boxShadow: palette.isDark
              ? '0 4px 0 0 rgba(15,23,42,0.85)'
              : '0 4px 0 0 rgba(148,163,184,0.42)',
          }}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          <span>Menu</span>
        </button>

        <h1
          className="font-display text-2xl font-bold sm:text-3xl"
          style={{ color: palette.textPrimary }}
        >
          Levels
        </h1>

        <div
          className="flex min-w-[78px] items-center justify-end gap-1.5 text-sm font-bold tabular-nums"
          style={{ color: palette.textPrimary }}
        >
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
          <span>
            {totalStars}/{maxStars}
          </span>
        </div>
      </header>

      {/* Tiered level grid */}
      <div className="flex flex-1 flex-col gap-7 pb-8">
        {TIER_ORDER.map((tier) => {
          const tierLevels = LEVELS.filter((l) => l.tier === tier);
          if (tierLevels.length === 0) return null;
          const accent = TIER_ACCENT[tier];

          return (
            <section key={tier}>
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h2
                  className="font-display text-lg font-bold"
                  style={{ color: palette.textPrimary }}
                >
                  {tier}
                </h2>
                <span
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: palette.textSecondary }}
                >
                  {tierLevels[0].rows}×{tierLevels[0].cols}–
                  {tierLevels[tierLevels.length - 1].rows}×{tierLevels[tierLevels.length - 1].cols}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {tierLevels.map((lvl) => {
                  const isUnlocked = lvl.id <= progress.unlockedLevel;
                  const record = progress.records[lvl.id];
                  const isCompleted = Boolean(record?.completed);
                  const isCurrent = lvl.id === progress.currentLevel && isUnlocked;

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => onSelectLevel(lvl.id)}
                      aria-label={
                        isUnlocked
                          ? `Level ${lvl.id}, ${lvl.title}, ${isCompleted ? `${record?.stars} stars` : 'unplayed'}`
                          : `Level ${lvl.id} locked`
                      }
                      className={`btn-3d relative flex min-h-[88px] flex-col items-center justify-center rounded-2xl p-2.5 text-center transition-transform focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80 ${
                        isUnlocked ? '' : 'cursor-not-allowed opacity-55'
                      }`}
                      style={
                        isUnlocked
                          ? isCompleted
                            ? {
                                background: `linear-gradient(180deg, ${accent}EE 0%, ${accent} 100%)`,
                                color: '#FFFFFF',
                                boxShadow: `0 5px 0 0 rgba(0,0,0,0.22), 0 10px 20px -8px rgba(15,23,42,0.35)`,
                              }
                            : {
                                background: palette.cardBg,
                                color: palette.textPrimary,
                                border: isCurrent ? `2.5px solid ${accent}` : '2px solid transparent',
                                boxShadow: palette.isDark
                                  ? '0 5px 0 0 rgba(15,23,42,0.85), 0 8px 16px -6px rgba(0,0,0,0.4)'
                                  : '0 5px 0 0 rgba(148,163,184,0.45), 0 8px 16px -6px rgba(15,65,125,0.16)',
                              }
                          : {
                              background: palette.isDark
                                ? 'rgba(30,41,59,0.55)'
                                : 'rgba(255,255,255,0.55)',
                              color: palette.textSecondary,
                              boxShadow: '0 3px 0 0 rgba(100,116,139,0.25)',
                            }
                      }
                    >
                      {isUnlocked ? (
                        <>
                          <span className="font-display text-2xl font-bold leading-none tabular-nums">
                            {lvl.id}
                          </span>
                          <div className="mt-2 flex items-center gap-0.5" aria-hidden="true">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  isCompleted && (record?.stars ?? 0) >= s
                                    ? 'fill-amber-300 text-amber-400'
                                    : isCompleted
                                      ? 'fill-white/25 text-white/35'
                                      : palette.isDark
                                        ? 'fill-slate-700 text-slate-600'
                                        : 'fill-slate-200 text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          {isCompleted && record ? (
                            <span className="mt-1 text-[10px] font-bold opacity-90 tabular-nums">
                              {record.bestScore}
                            </span>
                          ) : (
                            <span className="mt-1 text-[10px] font-semibold opacity-70 tabular-nums">
                              {lvl.rows}×{lvl.cols}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <Lock className="h-5 w-5 opacity-70" aria-hidden="true" />
                          <span className="font-display mt-1.5 text-sm font-bold tabular-nums opacity-80">
                            {lvl.id}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
